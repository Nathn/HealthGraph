'use client';

import { useEffect, useState, useCallback } from 'react';
import { getPatients, getPatientWithObservations } from '@/lib/patients-api';
import { analyzePatientPatterns, predictHealthRisk, orchestrateCare } from '@/lib/agents-api';
import { Patient, Observation, PatternAnalysis, HealthRiskPrediction, CareOrchestration } from '@/lib/types';
import LoadingSpinner, { LoadingPage } from '@/components/ui/LoadingSpinner';
import ErrorMessage, { ErrorPage } from '@/components/ui/ErrorMessage';

export default function DashboardPatient() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [observationsLoading, setObservationsLoading] = useState(false);
  
  // États pour les analyses IA
  const [aiAnalysis, setAiAnalysis] = useState<PatternAnalysis | null>(null);
  const [riskPrediction, setRiskPrediction] = useState<HealthRiskPrediction | null>(null);
  const [carePlan, setCarePlan] = useState<CareOrchestration | null>(null);
  const [medicalSummary, setMedicalSummary] = useState<{ conditions: string; medications: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Définir loadPatients comme fonction stable
  const loadPatients = useCallback(async () => {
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
  }, []);

  // Définir loadPatientData comme fonction stable
  const loadPatientData = useCallback(async (patientId: string) => {
    try {
      setObservationsLoading(true);
      setAiLoading(true);
      
      // Charger les données du patient
      const patientData = await getPatientWithObservations(patientId);
      setSelectedPatient(patientData);
      setObservations(patientData.observations || []);
      
      // Générer une synthèse médicale avec l'IA
      if (patientData.conditions.length > 3 || patientData.medications.length > 3) {
        const summary = {
          conditions: patientData.conditions.length > 3 
            ? `${patientData.conditions.length} conditions actives : ${patientData.conditions.slice(0, 3).map((c: any) => typeof c === 'string' ? c : c.name || c.display).join(', ')}${patientData.conditions.length > 3 ? ` et ${patientData.conditions.length - 3} autres` : ''}` 
            : patientData.conditions.map((c: any) => typeof c === 'string' ? c : c.name || c.display).join(', '),
          medications: patientData.medications.length > 3 
            ? `${patientData.medications.length} médications : ${patientData.medications.slice(0, 3).map((m: any) => typeof m === 'string' ? m : m.name || m.display).join(', ')}${patientData.medications.length > 3 ? ` et ${patientData.medications.length - 3} autres` : ''}` 
            : patientData.medications.map((m: any) => typeof m === 'string' ? m : m.name || m.display).join(', ')
        };
        setMedicalSummary(summary);
      } else {
        setMedicalSummary(null);
      }
      
      // Charger les analyses IA en parallèle
      const [analysis, risk, care] = await Promise.all([
        analyzePatientPatterns(patientId).catch((err) => {
          console.warn('Pattern analysis failed:', err.message);
          return null;
        }),
        predictHealthRisk(patientId).catch((err) => {
          console.warn('Risk prediction failed:', err.message);
          return null;
        }),
        orchestrateCare(patientId).catch((err) => {
          console.warn('Care orchestration failed:', err.message);
          return null;
        }),
      ]);
      
      setAiAnalysis(analysis);
      setRiskPrediction(risk);
      setCarePlan(care);
    } catch (err) {
      console.error('Error loading patient data:', err);
    } finally {
      setObservationsLoading(false);
      setAiLoading(false);
    }
  }, []); // useCallback sans dépendances car toutes les fonctions set sont stables

  // Charger la liste des patients au montage
  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  // Charger le premier patient et ses observations
  useEffect(() => {
    if (patients.length > 0 && !selectedPatient) {
      loadPatientData(patients[0]._id);
    }
  }, [patients.length, selectedPatient, loadPatientData]);

  const calculateAge = (birthDate: string): number => {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const getInitials = (name: { first: string; last: string }): string => {
    return `${name.first[0]}${name.last[0]}`.toUpperCase();
  };

  const getRecentObservations = (type: string, limit: number = 30): Observation[] => {
    return observations
      .filter((obs) => obs.type === type)
      .sort((a, b) => new Date(b.effectiveDateTime).getTime() - new Date(a.effectiveDateTime).getTime())
      .slice(0, limit);
  };

  if (loading) {
    return <LoadingPage message="Chargement des données patients..." />;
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

  if (!selectedPatient) {
    return <LoadingPage message="Chargement du patient..." />;
  }

  const age = calculateAge(selectedPatient.birthDate);
  const initials = getInitials(selectedPatient.name);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Sélecteur de patient */}
        {patients.length > 1 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Sélectionner un patient
            </label>
            <select
              value={selectedPatient._id}
              onChange={(e) => loadPatientData(e.target.value)}
              className="w-full md:w-96 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {patients.map((patient) => (
                <option key={patient._id} value={patient._id}>
                  {patient.name.first} {patient.name.last} - {calculateAge(patient.birthDate)} ans
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Header avec identité, photo, âge */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
              {initials}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {selectedPatient.name.first} {selectedPatient.name.last}
              </h1>
              <p className="text-gray-600 dark:text-gray-300">
                {age} ans • {selectedPatient.gender === 'male' ? 'Homme' : selectedPatient.gender === 'female' ? 'Femme' : selectedPatient.gender}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                ID FHIR: {selectedPatient.fhirId}
              </p>
            </div>
            <div className="ml-auto text-right">
              <span className="inline-block px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full text-sm">
                {observations.length} observations
              </span>
            </div>
          </div>
        </div>

        {/* Analyse IA et Risques de Santé */}
        {aiLoading ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
            <div className="flex items-center justify-center h-48">
              <LoadingSpinner size="lg" />
              <span className="ml-3 text-gray-600 dark:text-gray-300">Analyse IA en cours...</span>
            </div>
          </div>
        ) : (
          <>
            {/* Score de risque global */}
            {riskPrediction && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
                <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white flex items-center gap-2">
                  🎯 Évaluation des risques de santé
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Score global */}
                  <div className={`p-6 rounded-lg border-2 ${
                    (riskPrediction.riskLevel?.toLowerCase() === 'critical' || riskPrediction.level === 'Critical') ? 'bg-red-50 dark:bg-red-900/20 border-red-400' :
                    (riskPrediction.riskLevel?.toLowerCase() === 'high' || riskPrediction.level === 'High') ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-400' :
                    (riskPrediction.riskLevel?.toLowerCase() === 'moderate' || riskPrediction.riskLevel?.toLowerCase() === 'medium' || riskPrediction.level === 'Medium') ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-400' :
                    'bg-green-50 dark:bg-green-900/20 border-green-400'
                  }`}>
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">Niveau de risque</p>
                      <p className="text-4xl font-bold mb-1">
                        {(riskPrediction.riskLevel?.toLowerCase() === 'critical' || riskPrediction.level === 'Critical') ? 'CRITIQUE' :
                         (riskPrediction.riskLevel?.toLowerCase() === 'high' || riskPrediction.level === 'High') ? 'ÉLEVÉ' :
                         (riskPrediction.riskLevel?.toLowerCase() === 'moderate' || riskPrediction.riskLevel?.toLowerCase() === 'medium' || riskPrediction.level === 'Medium') ? 'MODÉRÉ' :
                         'FAIBLE'}
                      </p>
                      <p className="text-2xl font-semibold">Score: {(riskPrediction.riskScore * 100).toFixed(1)}/100</p>
                      {riskPrediction.confidence !== undefined && (
                        <p className="text-sm mt-2">Confiance: {(riskPrediction.confidence * 100).toFixed(0)}%</p>
                      )}
                    </div>
                  </div>

                  {/* Facteurs de risque */}
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Facteurs de risque principaux</h3>
                    <div className="space-y-2">
                      {riskPrediction.factors && riskPrediction.factors.length > 0 ? riskPrediction.factors.slice(0, 3).map((factor, index) => {
                        const impactPercent = Math.round(factor.impact * 100);
                        return (
                        <div key={index} className="flex items-center gap-3">
                          <div className="flex-1">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-medium text-gray-900 dark:text-white">{factor.name}</span>
                              <span className="text-sm text-gray-600 dark:text-gray-400">{impactPercent}%</span>
                            </div>
                            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div 
                                className={`h-full ${
                                  impactPercent > 70 ? 'bg-red-500' :
                                  impactPercent > 40 ? 'bg-orange-500' :
                                  'bg-yellow-500'
                                }`}
                                style={{ width: `${impactPercent}%` }}
                              />
                            </div>
                          </div>
                        </div>
                        );
                      }) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400">Aucun facteur de risque identifié</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Recommandations IA */}
                {riskPrediction.recommendations && riskPrediction.recommendations.length > 0 && (
                  <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-3">💡 Recommandations prioritaires</h3>
                    <ul className="space-y-2">
                      {riskPrediction.recommendations.slice(0, 3).map((rec: any, index: number) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-blue-900 dark:text-blue-200">
                          <span className="text-blue-500">▸</span>
                          {typeof rec === 'string' ? rec : (rec.title || rec.description || JSON.stringify(rec))}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Plan de soins orchestré par l'IA */}
            {carePlan && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
                <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white flex items-center gap-2">
                  📋 Plan de soins personnalisé
                </h2>
                
                <div className="space-y-4">
                  {/* Recommandations du plan de soins */}
                  {carePlan.recommendations && carePlan.recommendations.length > 0 && (
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <h3 className="font-semibold text-green-900 dark:text-green-300 mb-3">✅ Actions recommandées</h3>
                      <div className="space-y-3">
                        {carePlan.recommendations.map((rec: any, index: number) => (
                          <div key={index} className="p-3 bg-white dark:bg-gray-800 rounded border-l-4 border-green-500">
                            <div className="flex items-start gap-3">
                              <span className="text-green-500 text-xl">✓</span>
                              <div className="flex-1">
                                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                                  {typeof rec === 'string' ? rec : rec.title || rec.description}
                                </h4>
                                {typeof rec === 'object' && rec.description && rec.title && (
                                  <p className="text-xs text-gray-600 dark:text-gray-400">{rec.description}</p>
                                )}
                                {typeof rec === 'object' && rec.reasoning && (
                                  <p className="text-xs text-gray-500 dark:text-gray-500 mt-1 italic">💡 {rec.reasoning}</p>
                                )}
                                {typeof rec === 'object' && rec.timeframe && (
                                  <span className="inline-block mt-2 text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded">
                                    ⏱️ {rec.timeframe}
                                  </span>
                                )}
                              </div>
                              {typeof rec === 'object' && rec.priority && (
                                <span className={`text-xs px-2 py-1 rounded ${
                                  rec.priority === 'high' ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300' :
                                  rec.priority === 'medium' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300' :
                                  'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                }`}>
                                  {rec.priority}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Date de prochain suivi */}
                  {carePlan.nextReviewDate && (
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <p className="text-sm text-blue-900 dark:text-blue-200">
                        <strong>📅 Prochain suivi recommandé:</strong>{' '}
                        {new Date(carePlan.nextReviewDate).toLocaleDateString('fr-FR', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* Observations récentes - Version compacte */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            📈 Dernières mesures
          </h2>
          {observationsLoading ? (
            <div className="h-32 flex items-center justify-center">
              <LoadingSpinner size="lg" />
            </div>
          ) : observations.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {observations.slice(0, 8).map((obs) => (
                <div
                  key={obs._id}
                  className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center"
                >
                  <p className="text-xs text-gray-500 dark:text-gray-400 capitalize mb-1">
                    {obs.type.replace(/-/g, ' ')}
                  </p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">
                    {obs.value} <span className="text-sm font-normal">{obs.unit}</span>
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-center">Aucune observation disponible</p>
          )}
        </div>

        {/* Liste conditions chroniques (synthèse) */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white flex items-center justify-between">
            <span>Conditions chroniques</span>
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
              {selectedPatient.conditions.length} condition{selectedPatient.conditions.length > 1 ? 's' : ''}
            </span>
          </h2>
          {selectedPatient.conditions.length > 0 ? (
            medicalSummary ? (
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">📋</span>
                  <div className="flex-1">
                    <p className="text-sm text-blue-900 dark:text-blue-200 mb-2">
                      {medicalSummary.conditions}
                    </p>
                    <details className="mt-3">
                      <summary className="text-xs text-blue-700 dark:text-blue-300 cursor-pointer hover:underline">
                        Voir la liste complète ({selectedPatient.conditions.length} conditions)
                      </summary>
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                        {selectedPatient.conditions.map((condition: any, index: number) => (
                          <div key={index} className="text-xs p-2 bg-white dark:bg-gray-800 rounded border border-blue-200 dark:border-blue-800">
                            • {typeof condition === 'string' ? condition : (condition.name || condition.code || condition.display || JSON.stringify(condition))}
                          </div>
                        ))}
                      </div>
                    </details>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedPatient.conditions.map((condition: any, index: number) => (
                  <div key={index} className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border-l-4 border-blue-500">
                    <p className="text-sm text-gray-900 dark:text-white">
                      {typeof condition === 'string' ? condition : (condition.name || condition.code || condition.display || JSON.stringify(condition))}
                    </p>
                  </div>
                ))}
              </div>
            )
          ) : (
            <p className="text-gray-500 dark:text-gray-400">Aucune condition chronique enregistrée</p>
          )}
        </div>

        {/* Médications actuelles (synthèse) */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white flex items-center justify-between">
            <span>Médications actuelles</span>
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
              {selectedPatient.medications.length} médication{selectedPatient.medications.length > 1 ? 's' : ''}
            </span>
          </h2>
          {selectedPatient.medications.length > 0 ? (
            medicalSummary ? (
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">💊</span>
                  <div className="flex-1">
                    <p className="text-sm text-green-900 dark:text-green-200 mb-2">
                      {medicalSummary.medications}
                    </p>
                    <details className="mt-3">
                      <summary className="text-xs text-green-700 dark:text-green-300 cursor-pointer hover:underline">
                        Voir la liste complète ({selectedPatient.medications.length} médications)
                      </summary>
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                        {selectedPatient.medications.map((medication: any, index: number) => (
                          <div key={index} className="text-xs p-2 bg-white dark:bg-gray-800 rounded border border-green-200 dark:border-green-800 flex items-center justify-between">
                            <span>• {typeof medication === 'string' ? medication : (medication.name || medication.code || medication.display || JSON.stringify(medication))}</span>
                            <span className="text-[10px] px-1.5 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded ml-2">
                              Actif
                            </span>
                          </div>
                        ))}
                      </div>
                    </details>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedPatient.medications.map((medication: any, index: number) => (
                  <div key={index} className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border-l-4 border-green-500 flex items-center justify-between">
                    <p className="text-sm text-gray-900 dark:text-white">
                      {typeof medication === 'string' ? medication : (medication.name || medication.code || medication.display || JSON.stringify(medication))}
                    </p>
                    <span className="text-xs px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded">
                      Actif
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <p className="text-gray-500 dark:text-gray-400">Aucune médication enregistrée</p>
          )}
        </div>

        {/* Allergies */}
        {selectedPatient.allergies.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mt-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Allergies
            </h2>
            <div className="flex flex-wrap gap-2">
              {selectedPatient.allergies.map((allergy: any, index: number) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 rounded-full text-sm"
                >
                  ⚠️ {typeof allergy === 'string' ? allergy : (allergy.name || allergy.code || allergy.display || JSON.stringify(allergy))}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
