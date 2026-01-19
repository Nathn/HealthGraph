import { FhirClientService, FhirPatientData } from './fhir-client.service';

const CONDITIONS = ['asthma', 'diabetes', 'hypertension'];

interface SearchPatientOptions {
  excludeIds?: string[];
  maxPatients?: number;
  maxAttempts?: number;
}

/**
 * Service pour rechercher des patients qualifiés sur le serveur FHIR
 */
export class FhirPatientSearchService {
  private fhirClient: FhirClientService;

  constructor(fhirClient?: FhirClientService) {
    this.fhirClient = fhirClient || new FhirClientService();
  }

  /**
   * Calcule la date de 6 ans en arrière
   */
  private getSixYearsAgo(): string {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 6);
    return date.toISOString().split('T')[0];
  }

  /**
   * Sélectionne une condition de manière cyclique
   */
  private getConditionAtIndex(index: number): string {
    return CONDITIONS[index % CONDITIONS.length];
  }

  /**
   * Mélange un tableau (Fisher-Yates shuffle)
   */
  private shuffleArray<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /**
   * Extrait les IDs de patients uniques d'un bundle de conditions
   */
  private extractPatientIds(conditionBundle: any): string[] {
    const entries = conditionBundle.entry || [];
    const patientIds: string[] = [];

    for (const entry of entries) {
      const patientRef = entry.resource?.subject?.reference;
      if (patientRef) {
        const patientId = patientRef.split('/').pop();
        if (patientId) {
          patientIds.push(patientId);
        }
      }
    }

    return patientIds;
  }

  /**
   * Vérifie si un patient est qualifié (a des observations et médications)
   */
  private isPatientQualified(patientData: FhirPatientData | null): boolean {
    if (!patientData) {
      return false;
    }

    // Doit avoir des observations récentes
    if (patientData.observations.length === 0) {
      return false;
    }

    // Doit avoir des médications actives
    if (patientData.medications.length === 0) {
      return false;
    }

    return true;
  }

  /**
   * Recherche des patients qualifiés
   */
  async searchQualifiedPatients(
    options: SearchPatientOptions = {},
  ): Promise<FhirPatientData[]> {
    const {
      excludeIds = [],
      maxPatients = 10,
      maxAttempts = 50,
    } = options;

    const qualifiedPatients: FhirPatientData[] = [];
    const checkedPatientIds = new Set(excludeIds);
    const sixYearsAgo = this.getSixYearsAgo();

    console.log(`Recherche de ${maxPatients} patients qualifiés...`);
    console.log(`Date de référence (6 ans): ${sixYearsAgo}`);
    console.log(`${excludeIds.length} patient(s) à exclure\n`);

    let attempt = 0;
    let patientsAnalyzed = 0;
    let currentOffset = 0;
    let currentConditionIndex = 0;

    while (qualifiedPatients.length < maxPatients && attempt < maxAttempts) {
      attempt++;
      const condition = this.getConditionAtIndex(currentConditionIndex);

      console.log(
        `\nTentative #${attempt} - Recherche "${condition}" (offset: ${currentOffset})...`,
      );

      // Rechercher des conditions
      const conditionBundle = await this.fhirClient.searchConditions(
        condition,
        100,
        currentOffset,
      );

      if (!conditionBundle.entry || conditionBundle.entry.length === 0) {
        console.log('   ⚠️  Aucun résultat à cet offset, changement de condition...');
        // Passer à la condition suivante et réinitialiser l'offset
        currentConditionIndex++;
        currentOffset = 0;
        continue;
      }

      // Incrémenter l'offset pour la prochaine recherche (par batch de 100)
      currentOffset += 1;

      // Extraire et mélanger les IDs de patients
      let candidateIds = this.extractPatientIds(conditionBundle);
      candidateIds = candidateIds.filter((id) => !checkedPatientIds.has(id));
      candidateIds = this.shuffleArray(candidateIds);

      console.log(`${candidateIds.length} nouveaux patients à vérifier`);

      // Traiter les patients par lots raisonnables pour éviter le rate limiting
      const batchSize = Math.min(3, candidateIds.length);
      const batch = candidateIds.slice(0, batchSize);

      // Traiter les patients en parallèle
      const patientPromises = batch.map(async (patientId) => {
        checkedPatientIds.add(patientId);
        
        try {
          const patientData = await this.fhirClient.fetchPatientData(
            patientId,
            sixYearsAgo,
          );

          if (!this.isPatientQualified(patientData)) {
            return null;
          }

          // Patient qualifié !
          if (patientData) {
            patientData.mainCondition = condition;
            patientData.dateAdded = new Date().toISOString();
            return { patientId, patientData };
          }
        } catch (error) {
          return null;
        }
        return null;
      });

      const results = await Promise.all(patientPromises);
      
      // Afficher les résultats et ajouter les patients qualifiés
      for (let i = 0; i < results.length; i++) {
        if (qualifiedPatients.length >= maxPatients) {
          break;
        }

        patientsAnalyzed++;
        const result = results[i];
        const patientId = batch[i];

        if (result && result.patientData) {
          qualifiedPatients.push(result.patientData);
          
          const name = this.fhirClient.getPatientName(result.patientData.patient);
          const age = this.fhirClient.getAge(result.patientData.patient.birthDate);
          const gender = result.patientData.patient.gender || 'N/A';

          console.log(`   ✅ Patient ${patientId} QUALIFIÉ #${qualifiedPatients.length}/${maxPatients}`);
          console.log(`      ${name} (${gender}, ${age} ans)`);
          console.log(
            `      ${result.patientData.conditions.length} condition(s) | ${result.patientData.observations.length} obs. | ${result.patientData.medications.length} méd.`,
          );
        } else {
          console.log(`   ❌ Patient ${patientId} non qualifié`);
        }
      }

      console.log(
        `\n   📊 Progrès: ${qualifiedPatients.length}/${maxPatients} patients trouvés (${patientsAnalyzed} analysés)`,
      );

      // Pause entre les batches pour éviter le rate limiting
      if (qualifiedPatients.length < maxPatients) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    if (qualifiedPatients.length < maxPatients) {
      console.log(
        `\n ⚠️  Seulement ${qualifiedPatients.length}/${maxPatients} patients trouvés après ${attempt} tentatives`,
      );
    } else {
      console.log(
        `\nObjectif atteint ! ${maxPatients} patients trouvés`,
      );
    }

    return qualifiedPatients;
  }
}
