/**
 * API client pour les agents IA
 */

import apiClient from './api-client';
import {
  HealthRiskPrediction,
  EnvironmentalMonitoring,
  PatternAnalysis,
  CareOrchestration,
} from './types';

// ==================== Pattern Analyzer ====================

/**
 * Analyse les patterns d'un patient
 */
export async function analyzePatientPatterns(patientId: string): Promise<PatternAnalysis> {
  const response = await apiClient.get<PatternAnalysis>(`/api/agents/analyze/${patientId}`);
  return response;
}

// ==================== Data Collector ====================

export interface DataCollectionResult {
  message: string;
  patientsCollected: number;
  observationsCollected: number;
  errors: any[];
}

/**
 * Lance la collecte de données FHIR
 */
export async function collectFHIRData(numPatients: number = 10): Promise<DataCollectionResult> {
  const response = await apiClient.post<DataCollectionResult>('/api/agents/collect', {
    numPatients,
  });
  return response;
}

// ==================== Health Risk Predictor ====================

/**
 * Prédit les risques de santé pour un patient
 */
export async function predictHealthRisk(patientId: string): Promise<HealthRiskPrediction> {
  const response = await apiClient.post<HealthRiskPrediction>('/api/agents/predict-risk', {
    patientId,
  });
  return response;
}

// ==================== Environmental Monitor ====================

export interface MonitorEnvironmentParams {
  location: string;
  latitude?: number;
  longitude?: number;
  userThresholds?: {
    aqiMax?: number;
    pollenMax?: number;
    temperatureMin?: number;
    temperatureMax?: number;
  };
}

/**
 * Surveille l'environnement et génère des alertes
 */
export async function monitorEnvironment(
  params: MonitorEnvironmentParams
): Promise<EnvironmentalMonitoring> {
  const { location, latitude, longitude, userThresholds } = params;
  
  const queryParams: any = {};
  if (latitude !== undefined) queryParams.latitude = latitude;
  if (longitude !== undefined) queryParams.longitude = longitude;

  const response = await apiClient.get<EnvironmentalMonitoring>(
    `/api/agents/monitor/${location}`,
    queryParams
  );
  
  return response;
}

// ==================== Care Orchestrator ====================

/**
 * Orchestre le plan de soins complet pour un patient
 */
export async function orchestrateCare(patientId: string): Promise<CareOrchestration> {
  const response = await apiClient.get<CareOrchestration>(
    `/api/agents/orchestrate/${patientId}`
  );
  return response;
}

// ==================== Composite Functions ====================

/**
 * Récupère toutes les données pour un patient (dashboard complet)
 */
export async function getPatientDashboardData(patientId: string) {
  const [patterns, risk, care] = await Promise.all([
    analyzePatientPatterns(patientId).catch(() => null),
    predictHealthRisk(patientId).catch(() => null),
    orchestrateCare(patientId).catch(() => null),
  ]);

  return {
    patterns,
    risk,
    care,
  };
}

/**
 * Récupère toutes les données environnementales pour une localisation
 */
export async function getEnvironmentDashboardData(
  location: string,
  latitude?: number,
  longitude?: number
) {
  const monitoring = await monitorEnvironment({
    location,
    latitude,
    longitude,
  });

  return monitoring;
}
