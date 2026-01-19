/**
 * API client pour la gestion des patients
 */

import apiClient, { ApiResponse } from './api-client';
import { Patient, Observation } from './types';

export interface PatientsListResponse {
  patients: Patient[];
  total: number;
  page: number;
  limit: number;
}

export interface PatientWithObservations extends Patient {
  observations?: Observation[];
}

/**
 * Récupère la liste de tous les patients
 */
export async function getPatients(
  page: number = 1,
  limit: number = 10
): Promise<PatientsListResponse> {
  return apiClient.get<PatientsListResponse>('/api/patients', { page, limit });
}

/**
 * Récupère un patient par son ID
 */
export async function getPatientById(patientId: string): Promise<Patient> {
  const response = await apiClient.get<{ patient: Patient }>(`/api/patients/${patientId}`);
  return response.patient;
}

/**
 * Récupère un patient avec toutes ses observations
 */
export async function getPatientWithObservations(
  patientId: string
): Promise<PatientWithObservations> {
  const response = await apiClient.get<{ patient: PatientWithObservations }>(
    `/api/patients/${patientId}/full`
  );
  return response.patient;
}

/**
 * Récupère les observations d'un patient
 */
export async function getPatientObservations(
  patientId: string,
  options?: {
    type?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }
): Promise<Observation[]> {
  const response = await apiClient.get<{ observations: Observation[] }>(
    `/api/patients/${patientId}/observations`,
    options
  );
  return response.observations;
}

/**
 * Crée un nouveau patient
 */
export async function createPatient(patient: Omit<Patient, '_id'>): Promise<Patient> {
  const response = await apiClient.post<{ patient: Patient }>('/api/patients', patient);
  return response.patient;
}

/**
 * Met à jour un patient
 */
export async function updatePatient(
  patientId: string,
  updates: Partial<Patient>
): Promise<Patient> {
  const response = await apiClient.put<{ patient: Patient }>(
    `/api/patients/${patientId}`,
    updates
  );
  return response.patient;
}

/**
 * Supprime un patient
 */
export async function deletePatient(patientId: string): Promise<void> {
  await apiClient.delete(`/api/patients/${patientId}`);
}

/**
 * Recherche des patients par nom
 */
export async function searchPatients(query: string): Promise<Patient[]> {
  const response = await apiClient.get<{ patients: Patient[] }>('/api/patients/search', {
    q: query,
  });
  return response.patients;
}
