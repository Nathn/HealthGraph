import { Router } from 'express';
import { predictHealthRisk } from '../../agents/predictor';
import { monitorEnvironment } from '../../agents/environmental-monitor';
import { runDataCollector } from '../../agents/collector';
import { analyzePatientPatterns } from '../../agents/analyzer';
import { orchestrateCare } from '../../agents/care-orchestrator';

const router = Router();

/**
 * GET /api/agents/analyze/:patientId
 * Triggers the Pattern Analyzer agent to analyze a patient's data.
 * 
 * Path params:
 * - patientId: The MongoDB _id of the patient.
 */
router.get('/analyze/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const analysisResult = await analyzePatientPatterns(patientId);
    res.status(200).json({
      message: 'Patient pattern analysis completed.',
      ...analysisResult,
    });
  } catch (error) {
    console.error('Pattern analyzer agent error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'An unknown error occurred during pattern analysis',
    });
  }
});

/**
 * POST /api/agents/collect
 * Triggers the DataCollector agent to fetch FHIR data and store it in the database.
 * 
 * Body (optional):
 * {
 *   "numPatients": 10 // Number of patients to fetch
 * }
 */
router.post('/collect', async (req, res) => {
  try {
    const { numPatients } = req.body;
    const numberOfPatientsToCollect = numPatients ? parseInt(numPatients, 10) : 10;

    if (isNaN(numberOfPatientsToCollect) || numberOfPatientsToCollect <= 0) {
      return res.status(400).json({ error: 'Invalid numPatients provided.' });
    }

    const result = await runDataCollector(numberOfPatientsToCollect);
    res.status(200).json({
      message: 'Data collection process completed.',
      ...result,
    });
  } catch (error) {
    console.error('Data collector agent error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'An unknown error occurred during data collection',
    });
  }
});

router.post('/predict-risk', async (req, res) => {
  try {
    const { patientId } = req.body;
    if (!patientId) {
      return res.status(400).json({
        error: 'Missing required field: patientId'
      });
    }
    
    const prediction = await predictHealthRisk(patientId);
    res.json(prediction);
  } catch (error) {
    console.error('Prediction agent error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'An unknown error occurred'
    });
  }
});

/**
 * POST /api/agents/monitor/:location
 * Surveille l'environnement en temps réel et génère des alertes intelligentes
 * 
 * Query params:
 * - latitude (optional): Latitude de la localisation
 * - longitude (optional): Longitude de la localisation
 * 
 * Body (optional):
 * {
 *   "userThresholds": {
 *     "aqiMax": 150,
 *     "pollenMax": 8,
 *     "temperatureMin": 5,
 *     "temperatureMax": 35
 *   }
 * }
 */
router.get('/monitor/:location', async (req, res) => {
  try {
    const { location } = req.params;
    const { latitude, longitude } = req.query;
    const { userThresholds } = req.body || {};
    
    if (!location) {
      return res.status(400).json({
        error: 'Missing required parameter: location'
      });
    }
    
    const lat = latitude ? parseFloat(latitude as string) : undefined;
    const lon = longitude ? parseFloat(longitude as string) : undefined;
    
    const monitoring = await monitorEnvironment({
      location,
      latitude: lat,
      longitude: lon,
      userThresholds
    });
    
    res.json(monitoring);
  } catch (error) {
    console.error('Environmental monitoring error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'An unknown error occurred'
    });
  }
});

/**
 * GET /api/agents/orchestrate/:patientId
 * Orchestrates comprehensive care for a patient by combining analysis, prediction,
 * and generating personalized recommendations with a FHIR-compliant care plan.
 * 
 * Path params:
 * - patientId: The MongoDB _id of the patient.
 * 
 * Returns:
 * {
 *   "patientId": "string",
 *   "patientName": "string",
 *   "timestamp": "ISO date",
 *   "analysis": { ... },
 *   "prediction": { ... },
 *   "recommendations": [ ... ],
 *   "carePlan": { FHIR CarePlan resource },
 *   "nextReviewDate": "ISO date"
 * }
 */
router.get('/orchestrate/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const orchestrationResult = await orchestrateCare(patientId);
    res.status(200).json({
      message: 'Care orchestration completed successfully.',
      ...orchestrationResult,
    });
  } catch (error) {
    console.error('Care orchestrator agent error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'An unknown error occurred during care orchestration',
    });
  }
});

export default router;
