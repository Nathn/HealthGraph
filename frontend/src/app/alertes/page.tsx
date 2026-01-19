'use client';

import { useEffect, useState } from 'react';
import { getPatients } from '@/lib/patients-api';
import { predictHealthRisk, monitorEnvironment } from '@/lib/agents-api';
import { Patient, HealthRiskPrediction, EnvironmentalMonitoring } from '@/lib/types';
import LoadingSpinner, { LoadingPage } from '@/components/ui/LoadingSpinner';
import ErrorMessage, { ErrorPage } from '@/components/ui/ErrorMessage';

export default function EarlyWarning() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [prediction, setPrediction] = useState<HealthRiskPrediction | null>(null);
  const [monitoring, setMonitoring] = useState<EnvironmentalMonitoring | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [location] = useState('Paris');

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    loadEnvironmentalMonitoring();
  }, [location]);

  useEffect(() => {
    if (patients.length > 0 && !selectedPatient) {
      loadPrediction(patients[0]._id);
      setSelectedPatient(patients[0]);
    }
  }, [patients, selectedPatient]);

  const loadPatients = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getPatients(1, 50);
      setPatients(data.patients);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des patients');
    } finally {
      setLoading(false);
    }
  };

  const loadPrediction = async (patientId: string) => {
    try {
      const predictionData = await predictHealthRisk(patientId);
      setPrediction(predictionData);
    } catch (err) {
      console.error('Error loading prediction:', err);
      setPrediction(null);
    }
  };

  const loadEnvironmentalMonitoring = async () => {
    try {
      const monitoringData = await monitorEnvironment({ location });
      setMonitoring(monitoringData);
    } catch (err) {
      console.error('Error loading monitoring:', err);
      setMonitoring(null);
    }
  };

  const handlePatientChange = (patientId: string) => {
    const patient = patients.find((p) => p._id === patientId);
    if (patient) {
      setSelectedPatient(patient);
      loadPrediction(patientId);
    }
  };

  const getRiskColor = (level: string): string => {
    const normalized = level?.toLowerCase();
    switch (normalized) {
      case 'low':
        return 'bg-green-500';
      case 'medium':
      case 'moderate':
        return 'bg-yellow-500';
      case 'high':
        return 'bg-orange-500';
      case 'critical':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getRiskLabel = (level: string): string => {
    const normalized = level?.toLowerCase();
    switch (normalized) {
      case 'low':
        return 'Faible';
      case 'medium':
      case 'moderate':
        return 'Modéré';
      case 'high':
        return 'Élevé';
      case 'critical':
        return 'Critique';
      default:
        return 'Inconnu';
    }
  };

  const getAlertSeverityColor = (severity: string): string => {
    switch (severity) {
      case 'info':
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-400 text-blue-800 dark:text-blue-300';
      case 'warning':
        return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-400 text-yellow-800 dark:text-yellow-300';
      case 'danger':
        return 'bg-red-50 dark:bg-red-900/20 border-red-400 text-red-800 dark:text-red-300';
      default:
        return 'bg-gray-50 dark:bg-gray-700 border-gray-400 text-gray-800 dark:text-gray-300';
    }
  };

  const getSeverityIcon = (severity: string): string => {
    switch (severity) {
      case 'info':
        return 'ℹ️';
      case 'warning':
        return '⚠️';
      case 'danger':
        return '🚨';
      default:
        return '📢';
    }
  };

  if (loading) {
    return <LoadingPage message="Chargement des données de prédiction..." />;
  }

  if (error) {
    return <ErrorPage message={error} onRetry={loadPatients} />;
  }

  if (patients.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
        <div className="max-w-7xl mx-auto">
          <ErrorMessage
            title="Aucun patient trouvé"
            message="Utilisez l'agent DataCollector pour importer des données depuis FHIR."
            variant="info"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
          Early Warning - Alertes prédictives
        </h1>

        {/* Sélecteur de patient */}
        {patients.length > 1 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Sélectionner un patient
            </label>
            <select
              value={selectedPatient?._id || ''}
              onChange={(e) => handlePatientChange(e.target.value)}
              className="w-full md:w-96 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {patients.map((patient) => (
                <option key={patient._id} value={patient._id}>
                  {patient.name.first} {patient.name.last}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Loading state */}
        {!prediction && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 mb-6 flex flex-col items-center justify-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Analyse des risques en cours...</p>
          </div>
        )}

        {/* Score de risque global */}
        {prediction && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Score de risque global
            </h2>
            <div className="flex items-center gap-6">
              <div className="relative w-32 h-32">
                <div className={`absolute inset-0 ${getRiskColor(prediction.level || prediction.riskLevel || '')} rounded-full opacity-20`}></div>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-bold text-gray-900 dark:text-white">
                    {Math.round((prediction.riskScore || 0) * 100)}
                  </span>
                  <span className="text-sm text-gray-600 dark:text-gray-400">/ 100</span>
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Niveau de risque: {getRiskLabel(prediction.level || prediction.riskLevel || '')}
                </h3>
                {prediction.reasoning && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 italic mb-2">
                    💡 {prediction.reasoning}
                  </p>
                )}
                {prediction.confidence !== undefined && (
                  <p className="text-gray-600 dark:text-gray-300">
                    Confiance de la prédiction: {Math.round((prediction.confidence || 0) * 100)}%
                  </p>
                )}
                {prediction.timestamp && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    Dernière mise à jour: {new Date(prediction.timestamp).toLocaleString('fr-FR')}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Facteurs contributifs (breakdown) */}
        {prediction && prediction.factors && prediction.factors.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Facteurs contributifs
            </h2>
            <div className="space-y-4">
              {prediction.factors
                .sort((a, b) => b.impact - a.impact)
                .map((factor, index) => {
                  const impactPercent = Math.round(factor.impact * 100);
                  const borderColor =
                    impactPercent > 75
                      ? 'border-red-500'
                      : impactPercent > 50
                      ? 'border-orange-500'
                      : impactPercent > 25
                      ? 'border-yellow-500'
                      : 'border-green-500';
                  const barColor =
                    impactPercent > 75
                      ? 'bg-red-500'
                      : impactPercent > 50
                      ? 'bg-orange-500'
                      : impactPercent > 25
                      ? 'bg-yellow-500'
                      : 'bg-green-500';
                  const textColor =
                    impactPercent > 75
                      ? 'text-red-600'
                      : impactPercent > 50
                      ? 'text-orange-600'
                      : impactPercent > 25
                      ? 'text-yellow-600'
                      : 'text-green-600';

                  return (
                    <div key={index} className={`border-l-4 ${borderColor} pl-4`}>
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {factor.name}
                        </h3>
                        <span className={`${textColor} font-bold`}>{impactPercent}%</span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {factor.description}
                      </p>
                      <div className="mt-2 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${barColor} rounded-full`}
                          style={{ width: `${impactPercent}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Alertes environnementales */}
        {monitoring && monitoring.alerts && monitoring.alerts.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Alertes environnementales
            </h2>
            <div className="space-y-3">
              {monitoring.alerts.map((alert, index) => (
                <div
                  key={index}
                  className={`p-4 border-l-4 rounded ${getAlertSeverityColor(alert.severity)}`}
                >
                  <p className="font-semibold">
                    {getSeverityIcon(alert.severity)} {alert.type}
                  </p>
                  <p className="text-sm mt-1">{alert.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
