import axios, { AxiosInstance } from 'axios';

const BASE_URL = 'https://hapi.fhir.org/baseR4';

interface FhirResource {
  resourceType: string;
  id?: string;
  [key: string]: any;
}

interface FhirBundle {
  resourceType: 'Bundle';
  entry?: Array<{
    resource?: FhirResource;
    [key: string]: any;
  }>;
  [key: string]: any;
}

export interface FhirPatientData {
  id: string;
  patient: FhirResource;
  observations: FhirResource[];
  medications: FhirResource[];
  conditions: FhirResource[];
  mainCondition?: string;
  dateAdded?: string;
}

/**
 * Service client pour interagir avec l'API FHIR
 */
export class FhirClientService {
  private client: AxiosInstance;

  constructor(baseUrl: string = BASE_URL) {
    this.client = axios.create({
      baseURL: baseUrl,
      timeout: 15000,
      headers: {
        Accept: 'application/fhir+json',
      },
    });

    // Retry logic avec backoff exponentiel
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const config = error.config;
        if (!config || !config.retry) {
          config.retry = 0;
        }

        if (config.retry >= 3) {
          return Promise.reject(error);
        }

        if (
          error.response?.status === 429 ||
          error.response?.status >= 500
        ) {
          config.retry += 1;
          const delay = Math.pow(2, config.retry) * 1000;
          await this.sleep(delay);
          return this.client.request(config);
        }

        return Promise.reject(error);
      },
    );
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Récupère un patient par son ID
   */
  async getPatient(patientId: string): Promise<FhirResource | null> {
    try {
      await this.sleep(150); // Rate limiting pour éviter 429
      const response = await this.client.get(`/Patient/${patientId}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching patient ${patientId}:`, error);
      return null;
    }
  }

  /**
   * Récupère les observations d'un patient
   */
  async getObservations(
    patientId: string,
    dateFrom?: string,
  ): Promise<FhirResource[]> {
    try {
      await this.sleep(150); // Rate limiting pour éviter 429
      const params: any = {
        patient: patientId,
        _count: 100,
      };
      if (dateFrom) {
        params.date = `gt${dateFrom}`;
      }
      const response = await this.client.get<FhirBundle>('/Observation', {
        params,
      });
      return response.data.entry?.map((e) => e.resource!).filter(Boolean) || [];
    } catch (error) {
      console.error(`Error fetching observations for ${patientId}:`, error);
      return [];
    }
  }

  /**
   * Récupère les médications actives d'un patient
   */
  async getMedications(patientId: string): Promise<FhirResource[]> {
    try {
      await this.sleep(150); // Rate limiting pour éviter 429
      const response = await this.client.get<FhirBundle>('/MedicationRequest', {
        params: {
          patient: patientId,
          status: 'active',
          _count: 50,
        },
      });
      return response.data.entry?.map((e) => e.resource!).filter(Boolean) || [];
    } catch (error) {
      console.error(`Error fetching medications for ${patientId}:`, error);
      return [];
    }
  }

  /**
   * Récupère les conditions d'un patient
   */
  async getConditions(patientId: string): Promise<FhirResource[]> {
    try {
      await this.sleep(150); // Rate limiting pour éviter 429
      const response = await this.client.get<FhirBundle>('/Condition', {
        params: {
          patient: patientId,
          _count: 50,
        },
      });
      return response.data.entry?.map((e) => e.resource!).filter(Boolean) || [];
    } catch (error) {
      console.error(`Error fetching conditions for ${patientId}:`, error);
      return [];
    }
  }

  /**
   * Récupère toutes les données d'un patient en parallèle
   */
  async fetchPatientData(
    patientId: string,
    dateFrom?: string,
  ): Promise<FhirPatientData | null> {
    try {
      const [patient, observations, medications, conditions] = await Promise.all([
        this.getPatient(patientId),
        this.getObservations(patientId, dateFrom),
        this.getMedications(patientId),
        this.getConditions(patientId),
      ]);

      if (!patient) {
        return null;
      }

      return {
        id: patientId,
        patient,
        observations,
        medications,
        conditions,
      };
    } catch (error) {
      console.error(`Error fetching patient data for ${patientId}:`, error);
      return null;
    }
  }

  /**
   * Recherche des conditions par texte
   */
  async searchConditions(
    conditionText: string,
    count = 100,
    offset = 0,
  ): Promise<FhirBundle> {
    try {
      const response = await this.client.get<FhirBundle>('/Condition', {
        params: {
          'code:text': conditionText,
          _count: count,
          _offset: offset,
        },
      });
      return response.data;
    } catch (error) {
      console.error(`Error searching conditions for ${conditionText}:`, error);
      return { resourceType: 'Bundle' };
    }
  }

  /**
   * Extrait le nom d'un patient
   */
  getPatientName(patient: FhirResource): string {
    if (patient.name && patient.name.length > 0) {
      const name = patient.name[0];
      const given = name.given ? name.given.join(' ') : '';
      const family = name.family || '';
      return `${given} ${family}`.trim();
    }
    return 'Nom inconnu';
  }

  /**
   * Calcule l'âge d'un patient
   */
  getAge(birthDate?: string): number | string {
    if (!birthDate) {
      return 'N/A';
    }
    const birthYear = parseInt(birthDate.split('-')[0]);
    const currentYear = new Date().getFullYear();
    return currentYear - birthYear;
  }
}
