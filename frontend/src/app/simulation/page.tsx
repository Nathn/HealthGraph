'use client';

import { useEffect, useState } from 'react';
import { getPatients, getPatientWithObservations } from '@/lib/patients-api';
import { analyzePatientPatterns } from '@/lib/agents-api';
import { Patient, PatternAnalysis } from '@/lib/types';
import LoadingSpinner, { LoadingPage } from '@/components/ui/LoadingSpinner';
import ErrorMessage from '@/components/ui/ErrorMessage';

export default function HealthTwin() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [analysis, setAnalysis] = useState<PatternAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [observations, setObservations] = useState<any[]>([]);
  
  const [activite, setActivite] = useState(5);
  const [alimentation, setAlimentation] = useState(5);

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (patients.length > 0 && !selectedPatient) {
      loadPatientAnalysis(patients[0]._id);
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

  const loadPatientAnalysis = async (patientId: string) => {
    try {
      const [analysisData, patientData] = await Promise.all([
        analyzePatientPatterns(patientId),
        getPatientWithObservations(patientId)
      ]);
      setAnalysis(analysisData);
      setObservations(patientData.observations || []);
    } catch (err) {
      console.error('Error loading analysis:', err);
      setAnalysis(null);
      setObservations([]);
    }
  };

  const handlePatientChange = (patientId: string) => {
    const patient = patients.find((p) => p._id === patientId);
    if (patient) {
      setSelectedPatient(patient);
      loadPatientAnalysis(patientId);
    }
  };

  const getLatestMetric = (type: string): number | null => {
    const metric = observations
      .filter(obs => obs.type === type)
      .sort((a, b) => new Date(b.effectiveDateTime).getTime() - new Date(a.effectiveDateTime).getTime())[0];
    return metric ? metric.value : null;
  };

  const getAverageMetric = (type: string): number | null => {
    const metrics = observations.filter(obs => obs.type === type);
    if (metrics.length === 0) return null;
    const sum = metrics.reduce((acc, obs) => acc + obs.value, 0);
    return sum / metrics.length;
  };

  const calculateProjection = (metric: string, baseValue: number): number => {
    const activityImpact = (activite - 5) * 0.02; // -10% à +10%
    const dietImpact = (alimentation - 5) * 0.015; // -7.5% à +7.5%
    const totalImpact = activityImpact + dietImpact;
    
    return baseValue * (1 - totalImpact);
  };

  // Métriques calculées
  const currentGlucose = getAverageMetric('blood-glucose') || 7.5;
  const currentSystolic = getLatestMetric('blood-pressure-systolic') || 140;
  const currentDiastolic = getLatestMetric('blood-pressure-diastolic') || 90;
  const currentWeight = getLatestMetric('body-weight') || 85;
  const currentHeight = getLatestMetric('body-height') || 1.75;
  const currentBMI = currentWeight / (currentHeight * currentHeight);

  // Projections
  const projectedGlucose = calculateProjection('glucose', currentGlucose);
  const projectedSystolic = calculateProjection('systolic', currentSystolic);
  const projectedDiastolic = calculateProjection('diastolic', currentDiastolic);
  const projectedBMI = calculateProjection('bmi', currentBMI);
  const projectedWeight = currentWeight * (projectedBMI / currentBMI);

  if (loading) {
    return <LoadingPage message="Chargement de la simulation..." />;
  }

  if (error || patients.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
        <div className="max-w-7xl mx-auto">
          <ErrorMessage
            title="Impossible de charger la simulation"
            message={error || 'Aucun patient disponible'}
            onRetry={loadPatients}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
          Health Twin - Simulation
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

        {/* Analyse des patterns */}
        {analysis && analysis.patterns && analysis.patterns.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Analyse de vos données
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analysis.patterns.slice(0, 4).map((pattern, index) => (
                <div
                  key={index}
                  className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white capitalize">
                      {pattern.type}
                    </h3>
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        pattern.trend === 'increasing'
                          ? 'bg-red-100 text-red-800'
                          : pattern.trend === 'decreasing'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {pattern.trend === 'increasing'
                        ? '↗ En hausse'
                        : pattern.trend === 'decreasing'
                        ? '↘ En baisse'
                        : '→ Stable'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                    {pattern.description}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Confiance: {Math.round(pattern.confidence * 100)}%
                  </p>
                </div>
              ))}
            </div>
            {analysis.insights && analysis.insights.length > 0 && (
              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                <p className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
                  💡 Insights clés
                </p>
                <ul className="space-y-1">
                  {analysis.insights.slice(0, 3).map((insight, index) => (
                    <li key={index} className="text-sm text-blue-800 dark:text-blue-400">
                      • {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Sliders comportement (activité, alimentation) */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-900 dark:text-white">Ajustez vos paramètres</h2>
          
          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Activité physique (heures/semaine): <span className="font-bold text-blue-600">{activite}h</span>
            </label>
            <input 
              type="range" 
              min="0" 
              max="15" 
              value={activite}
              onChange={(e) => setActivite(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Sédentaire</span>
              <span>Modéré</span>
              <span>Très actif</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Qualité de l'alimentation: <span className="font-bold text-green-600">{alimentation}/10</span>
            </label>
            <input 
              type="range" 
              min="1" 
              max="10" 
              value={alimentation}
              onChange={(e) => setAlimentation(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Mauvaise</span>
              <span>Moyenne</span>
              <span>Excellente</span>
            </div>
          </div>
        </div>

        {/* Graphiques before/after */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">État actuel</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Glycémie moyenne</span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{currentGlucose.toFixed(1)} mmol/L</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${currentGlucose > 7 ? 'bg-orange-500' : currentGlucose > 6 ? 'bg-yellow-500' : 'bg-green-500'}`} style={{width: `${Math.min((currentGlucose / 10) * 100, 100)}%`}}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Tension artérielle</span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{Math.round(currentSystolic)}/{Math.round(currentDiastolic)}</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${currentSystolic > 140 ? 'bg-red-500' : currentSystolic > 130 ? 'bg-orange-500' : 'bg-green-500'}`} style={{width: `${Math.min((currentSystolic / 180) * 100, 100)}%`}}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-300">IMC</span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{currentBMI.toFixed(1)}</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${currentBMI > 30 ? 'bg-red-500' : currentBMI > 25 ? 'bg-yellow-500' : 'bg-green-500'}`} style={{width: `${Math.min((currentBMI / 40) * 100, 100)}%`}}></div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-2 border-green-500">
            <h3 className="text-lg font-semibold mb-4 text-green-800 dark:text-green-300">Projection (6 mois)</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Glycémie moyenne</span>
                  <span className="text-sm font-semibold text-green-700 dark:text-green-400">{projectedGlucose.toFixed(1)} mmol/L {projectedGlucose < currentGlucose ? '↓' : '↑'}</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full" style={{width: `${Math.min((projectedGlucose / 10) * 100, 100)}%`}}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Tension artérielle</span>
                  <span className="text-sm font-semibold text-green-700 dark:text-green-400">{Math.round(projectedSystolic)}/{Math.round(projectedDiastolic)} {projectedSystolic < currentSystolic ? '↓' : '↑'}</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full" style={{width: `${Math.min((projectedSystolic / 180) * 100, 100)}%`}}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-300">IMC</span>
                  <span className="text-sm font-semibold text-green-700 dark:text-green-400">{projectedBMI.toFixed(1)} {projectedBMI < currentBMI ? '↓' : '↑'}</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full" style={{width: `${Math.min((projectedBMI / 40) * 100, 100)}%`}}></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Prédiction impact */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Prédiction d'impact</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg text-center">
              <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                {(((currentSystolic - projectedSystolic) / currentSystolic) * 100).toFixed(0)}%
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">Réduction du risque cardiovasculaire</p>
            </div>
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {(currentWeight - projectedWeight) > 0 ? '-' : '+'}{Math.abs(currentWeight - projectedWeight).toFixed(1)}kg
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                {currentWeight - projectedWeight > 0 ? 'Perte' : 'Gain'} de poids estimé
              </p>
            </div>
            <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg text-center">
              <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                +{Math.round((activite / 5) * 10 + (alimentation / 10) * 10)}%
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">Amélioration de l'énergie quotidienne</p>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
            <p className="font-semibold text-blue-900 dark:text-blue-300">💡 Recommandation personnalisée</p>
            <p className="text-sm text-blue-800 dark:text-blue-400 mt-2">
              Avec {activite}h d'activité par semaine et une alimentation de qualité {alimentation}/10, 
              {projectedGlucose < currentGlucose && projectedSystolic < currentSystolic ? (
                <> vous pourriez améliorer significativement votre santé cardiovasculaire et métabolique en 6 mois.</>
              ) : activite < 3 || alimentation < 5 ? (
                <> augmentez votre activité physique et améliorez votre alimentation pour obtenir de meilleurs résultats.</>
              ) : (
                <> vous êtes sur la bonne voie pour maintenir une bonne santé.</>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
