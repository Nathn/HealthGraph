import { Patient, IPatient } from '../models/patient.model';
import { Observation } from '../models/observation.model';
import { FhirPatientSearchService, FhirPatientData } from '../services/fhir';

/**
 * Récupère les données des patients depuis le serveur FHIR.
 * @param numPatients Le nombre de patients à récupérer.
 * @returns Une promesse qui se résout avec les données des patients.
 */
async function fetchFhirPatients(numPatients: number): Promise<FhirPatientData[]> {
  const searchService = new FhirPatientSearchService();
  return await searchService.searchQualifiedPatients({
    maxPatients: numPatients,
    maxAttempts: 50,
  });
}

/**
 * Processes the raw FHIR data and saves it to MongoDB.
 * @param patientData The array of patient data from the Python script.
 */
async function saveDataToDb(patientData: FhirPatientData[]) {
  if (!patientData || patientData.length === 0) {
    return { patientCount: 0, observationCount: 0 };
  }

  const patientOps = [];
  const observationOps = [];

  for (const data of patientData) {
    // Prepare patient document
    const patientResource = data.patient;
    const name = patientResource.name?.[0];
    const patientDoc: Partial<IPatient> = {
      fhirId: data.id,
      name: {
        first: name?.given?.join(' ') || '',
        last: name?.family || '',
      },
      birthDate: patientResource.birthDate ? new Date(patientResource.birthDate) : undefined,
      gender: patientResource.gender,
      conditions: data.conditions.map(
        (c: any) => c?.code?.coding?.[0]?.display || c?.code?.text || 'Unknown Condition',
      ),
      medications: data.medications.map(
        (m: any) =>
          m?.medicationCodeableConcept?.coding?.[0]?.display ||
          m?.medicationCodeableConcept?.text ||
          'Unknown Medication',
      ),
      allergies: [], // Allergies are not fetched by the script
    };

    patientOps.push({
      updateOne: {
        filter: { fhirId: data.id },
        update: { $set: patientDoc },
        upsert: true,
      },
    });
  }

  // First, upsert all patients to ensure they exist and we can get their _id
  try {
    await Patient.bulkWrite(patientOps, { ordered: false });
  } catch (error: any) {
    // Handle duplicate key errors gracefully for patients
    if (error.code === 11000) {
      console.warn('⚠️  Some patients already exist and were updated');
    } else {
      throw error;
    }
  }

  // Create a map of fhirId -> _id for efficient lookup
  const fhirIds = patientData.map((p) => p.id);
  const savedPatients = await Patient.find({ fhirId: { $in: fhirIds } }).select('_id fhirId');
  const patientIdMap = new Map(savedPatients.map((p) => [p.fhirId, p._id]));

  for (const data of patientData) {
    const patientMongoId = patientIdMap.get(data.id);
    if (!patientMongoId) continue;

    console.log(`   Processing ${data.observations.length} observations for patient ${data.id}...`);

    for (const obs of data.observations) {
      // Les observations sont déjà des resources (pas de .resource)
      if (!obs) continue;

      // Extraire la valeur selon différents formats possibles
      let observationValue: number | undefined;
      let unit: string | undefined;

      if (obs.valueQuantity?.value !== undefined) {
        // Format quantitatif (le plus courant pour les mesures)
        observationValue = obs.valueQuantity.value;
        unit = obs.valueQuantity.unit;
      } else if (obs.component && obs.component.length > 0) {
        // Format avec composants (ex: pression artérielle)
        const firstComponent = obs.component[0];
        if (firstComponent.valueQuantity?.value !== undefined) {
          observationValue = firstComponent.valueQuantity.value;
          unit = firstComponent.valueQuantity.unit;
        }
      } else if (typeof obs.valueString === 'string' && !isNaN(parseFloat(obs.valueString))) {
        // Valeur en string convertible en nombre
        observationValue = parseFloat(obs.valueString);
      } else if (typeof obs.valueInteger === 'number') {
        // Valeur entière
        observationValue = obs.valueInteger;
      }

      // Ignorer les observations sans valeur numérique
      if (observationValue === undefined) {
        continue;
      }

      // Générer un fhirId unique pour cette observation
      const fhirId = obs.id ? `Observation/${obs.id}` : undefined;

      // Valider et créer une date valide pour timestamp
      let timestamp = new Date();
      if (obs.effectiveDateTime) {
        const parsedDate = new Date(obs.effectiveDateTime);
        if (!isNaN(parsedDate.getTime())) {
          timestamp = parsedDate;
        }
      }

      const observationDoc = {
        patientId: patientMongoId,
        fhirId: fhirId,
        type: obs.code?.coding?.[0]?.display || obs.code?.text || 'Unknown Observation',
        value: observationValue,
        unit: unit || '',
        datetime: timestamp, // TimeField pour time-series collection
        timestamp: timestamp,
        source: 'FHIR',
      };

      // Debug: vérifier que datetime est bien une Date
      if (observationOps.length === 0) {
        console.log('   Sample observation document:', {
          ...observationDoc,
          datetime: observationDoc.datetime.toISOString(),
          datetimeType: typeof observationDoc.datetime,
          isDate: observationDoc.datetime instanceof Date,
        });
      }

      observationOps.push({
        insertOne: {
          document: observationDoc,
        },
      });
    }
  }

  console.log(`   Prepared ${observationOps.length} observations for insertion...`);

  let observationResult = null;
  if (observationOps.length > 0) {
    try {
      observationResult = await Observation.bulkWrite(observationOps, { ordered: false });
      console.log(`   ✅ Successfully inserted ${observationResult.insertedCount} observations`);
    } catch (error: any) {
      // Handle duplicate key errors gracefully
      if (error.code === 11000) {
        // Compter les insertions réussies malgré les duplicates
        const insertedCount = error.result?.nInserted || error.result?.insertedCount || 0;
        const duplicateCount = error.writeErrors?.length || 0;
        
        console.warn(`⚠️  ${duplicateCount} duplicate(s) skipped`);
        console.log(`   ✅ Successfully inserted ${insertedCount} new observations`);
        
        // Extraire le résultat avec le bon compte
        observationResult = error.result || {
          insertedCount: insertedCount,
          nInserted: insertedCount,
        };
      } else {
        console.error('   ❌ Unexpected error saving observations:', error);
        throw error;
      }
    }
  } else {
    console.warn('   ⚠️  No observations to insert!');
  }

  return {
    patientCount: patientOps.length,
    observationCount: observationResult?.insertedCount || observationResult?.nInserted || 0,
  };
}

/**
 * Main function for the DataCollector agent.
 * Fetches data from the FHIR script and saves it to the database.
 * @param numPatients The number of patients to collect.
 */
export async function runDataCollector(numPatients = 10) {
  console.log(`Starting data collection for ${numPatients} patients...`);
  const patientData = await fetchFhirPatients(numPatients);
  console.log(`Successfully fetched ${patientData.length} patients from FHIR source.`);
  console.log('Saving data to database...');
  const result = await saveDataToDb(patientData);
  console.log(
    `Data collection complete. Saved ${result.patientCount} patients and ${result.observationCount} observations.`,
  );
  return result;
}
