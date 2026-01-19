'use client';

import { useEffect, useState } from 'react';
import { getPatients, getPatientWithObservations } from '@/lib/patients-api';
import { orchestrateCare } from '@/lib/agents-api';
import { Patient, CareOrchestration, Observation } from '@/lib/types';
import LoadingSpinner, { LoadingPage } from '@/components/ui/LoadingSpinner';
import ErrorMessage from '@/components/ui/ErrorMessage';

export default function VisualisationsCorrelations() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [orchestration, setOrchestration] = useState<CareOrchestration | null>(null);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [loading, setLoading] = useState(true);
  const [orchestrationLoading, setOrchestrationLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (patients.length > 0 && !selectedPatient) {
      loadPatientData(patients[0]._id);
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

  const loadPatientData = async (patientId: string) => {
    try {
      setOrchestrationLoading(true);
      const [orchestrationData, patientData] = await Promise.all([
        orchestrateCare(patientId),
        getPatientWithObservations(patientId)
      ]);
      setOrchestration(orchestrationData);
      setObservations(patientData.observations || []);
    } catch (err) {
      console.error('Error loading patient data:', err);
      setOrchestration(null);
    } finally {
      setOrchestrationLoading(false);
    }
  };

  const handlePatientChange = (patientId: string) => {
    const patient = patients.find((p) => p._id === patientId);
    if (patient) {
      setSelectedPatient(patient);
      loadPatientData(patientId);
    }
  };

  // Helper pour calculer des statistiques des observations
  const getObservationStats = () => {
    const stats: Record<string, { avg: number; min: number; max: number; count: number }> = {};
    
    observations.forEach(obs => {
      const numValue = typeof obs.value === 'number' ? obs.value : parseFloat(obs.value);
      if (isNaN(numValue)) return;
      
      if (!stats[obs.type]) {
        stats[obs.type] = { avg: 0, min: numValue, max: numValue, count: 0 };
      }
      
      stats[obs.type].avg += numValue;
      stats[obs.type].min = Math.min(stats[obs.type].min, numValue);
      stats[obs.type].max = Math.max(stats[obs.type].max, numValue);
      stats[obs.type].count++;
    });
    
    Object.keys(stats).forEach(type => {
      stats[type].avg = stats[type].avg / stats[type].count;
    });
    
    return stats;
  };

  if (loading) {
    return <LoadingPage message="Chargement des données..." />;
  }

  if (error || patients.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
        <div className="max-w-7xl mx-auto">
          <ErrorMessage
            title="Impossible de charger les données"
            message={error || 'Aucun patient disponible'}
            onRetry={loadPatients}
          />
        </div>
      </div>
    );
  }

  const obsStats = getObservationStats();
  const obsTypes = Object.keys(obsStats);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
          Visualisations & Corrélations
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

        {/* Loader pour l'analyse IA */}
        {orchestrationLoading && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 mb-6">
            <div className="flex flex-col items-center justify-center">
              <LoadingSpinner size="lg" />
              <p className="mt-4 text-gray-600 dark:text-gray-400 text-center">
                 Analyse en cours par l'IA...
              </p>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-500 text-center">
                Détection des patterns et génération du plan de soins
              </p>
            </div>
          </div>
        )}

        {/* Plan de soins */}
        {!orchestrationLoading && orchestration && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Plan de soins orchestré</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400">Patient</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">{orchestration.patientName}</p>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400">Date de revue</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">{new Date(orchestration.nextReviewDate).toLocaleDateString('fr-FR')}</p>
              </div>
              <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400">Dernière mise à jour</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">{new Date(orchestration.timestamp).toLocaleDateString('fr-FR')}</p>
              </div>
            </div>
          </div>
        )}

        {/* Profil de risque */}
        {!orchestrationLoading && orchestration && orchestration.prediction && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Profil de risque patient</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col items-center justify-center p-6">
                <div className="relative w-64 h-64">
                  <svg viewBox="0 0 200 200" className="transform -rotate-90">
                    <circle cx="100" cy="100" r="80" fill="none" stroke="#e5e7eb" strokeWidth="20" />
                    <circle 
                      cx="100" 
                      cy="100" 
                      r="80" 
                      fill="none" 
                      stroke={
                        (orchestration.prediction.riskLevel?.toLowerCase() === 'critical' || orchestration.prediction.level === 'Critical') ? '#ef4444' : 
                        (orchestration.prediction.riskLevel?.toLowerCase() === 'high' || orchestration.prediction.level === 'High') ? '#f97316' : 
                        (orchestration.prediction.riskLevel?.toLowerCase() === 'medium' || orchestration.prediction.level === 'Medium') ? '#eab308' : '#22c55e'
                      } 
                      strokeWidth="20" 
                      strokeDasharray={`${orchestration.prediction.riskScore * 100 * 5.03} 503`} 
                      strokeLinecap="round" 
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-4xl font-bold text-gray-900 dark:text-white">
                      {Math.round(orchestration.prediction.riskScore * 100)}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Score de risque</p>
                    <p className={`text-lg font-semibold mt-2 ${
                      (orchestration.prediction.riskLevel?.toLowerCase() === 'critical' || orchestration.prediction.level === 'Critical') ? 'text-red-600' : 
                      (orchestration.prediction.riskLevel?.toLowerCase() === 'high' || orchestration.prediction.level === 'High') ? 'text-orange-600' : 
                      (orchestration.prediction.riskLevel?.toLowerCase() === 'medium' || orchestration.prediction.level === 'Medium' || orchestration.prediction.riskLevel === 'moderate') ? 'text-yellow-600' : 'text-green-600'
                    }`}>
                      {(orchestration.prediction.riskLevel?.toLowerCase() === 'critical' || orchestration.prediction.level === 'Critical') ? 'CRITIQUE' :
                       (orchestration.prediction.riskLevel?.toLowerCase() === 'high' || orchestration.prediction.level === 'High') ? 'ÉLEVÉ' :
                       (orchestration.prediction.riskLevel?.toLowerCase() === 'medium' || orchestration.prediction.level === 'Medium' || orchestration.prediction.riskLevel === 'moderate') ? 'MODÉRÉ' : 'FAIBLE'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Analyse du risque</h3>
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">{orchestration.prediction.reasoning}</p>
              </div>
            </div>
          </div>
        )}

        {/* Statistiques des observations */}
        {!orchestrationLoading && observations.length > 0 && obsTypes.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Statistiques des observations</h2>
            <div className="space-y-6">
              {obsTypes.slice(0, 6).map((type) => {
                const stat = obsStats[type];
                const range = stat.max - stat.min;
                const normalizedAvg = range > 0 ? ((stat.avg - stat.min) / range) * 100 : 50;
                return (
                  <div key={type}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">{type.replace('-', ' ')}</span>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{stat.count} mesures</span>
                    </div>
                    <div className="relative h-8 bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden">
                      <div className="absolute inset-y-0 left-0 right-0 flex items-center px-2">
                        <div className="w-full bg-blue-200 dark:bg-blue-800 h-2 rounded-full"></div>
                      </div>
                      <div className="absolute top-0 bottom-0 w-1 bg-blue-600" style={{ left: `${normalizedAvg}%` }}></div>
                      <div className="absolute inset-0 flex items-center justify-between px-2 text-xs font-semibold">
                        <span className="text-gray-700 dark:text-gray-300">Min: {stat.min.toFixed(1)}</span>
                        <span className="text-blue-900 dark:text-blue-300">Moy: {stat.avg.toFixed(1)}</span>
                        <span className="text-gray-700 dark:text-gray-300">Max: {stat.max.toFixed(1)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Résumé IA */}
        {!orchestrationLoading && orchestration && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">🤖 Résumé de l'analyse IA</h2>
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
              <p className="text-sm text-blue-900 dark:text-blue-300 leading-relaxed">
                {orchestration.analysis?.summary || 'Analyse du patient basée sur les données disponibles.'}
              </p>
            </div>
            {orchestration.analysis && (
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded">
                  <p className="text-xs text-gray-600 dark:text-gray-400">Observations analysées</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
                    {orchestration.analysis.observationCount} mesures
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded">
                  <p className="text-xs text-gray-600 dark:text-gray-400">Période d'analyse</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
                    {new Date(orchestration.analysis.period.endDate).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
