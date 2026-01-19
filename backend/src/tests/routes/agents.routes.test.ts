// backend/src/tests/routes/agents.routes.test.ts
import request from 'supertest';
import express from 'express';

// Mock des agents AVANT les imports
jest.mock('../../agents/environmental-monitor');
jest.mock('../../agents/predictor');
jest.mock('../../agents/collector');
jest.mock('../../config/vertexai', () => ({
  vertexAI: {
    getGenerativeModel: jest.fn(() => ({
      generateContent: jest.fn()
    }))
  }
}));

import agentsRoutes from '../../api/routes/agents';
import { monitorEnvironment } from '../../agents/environmental-monitor';
import { predictHealthRisk } from '../../agents/predictor';
import { runDataCollector } from '../../agents/collector';

const app = express();
app.use(express.json());
app.use('/api/agents', agentsRoutes);

describe('Agents Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/agents/monitor/:location', () => {
    it('should monitor environment for a given location', async () => {
      const mockResult = {
        timestamp: '2025-11-01T10:00:00Z',
        location: 'Nice',
        currentConditions: {
          aqi: 75,
          aqiLevel: 'Moderate',
          pollen: 5,
          temperature: 22,
          humidity: 60
        },
        alerts: [],
        aiAnalysis: {
          dangerousPatterns: [],
          contextualAlerts: [],
          preventiveActions: [],
          reasoning: 'Conditions normales'
        },
        healthImpact: {
          riskLevel: 'low',
          affectedGroups: [],
          symptoms: []
        }
      };

      (monitorEnvironment as jest.Mock).mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/api/agents/monitor/Nice')
        .expect(200);

      expect(response.body).toEqual(mockResult);
      expect(monitorEnvironment).toHaveBeenCalledWith({
        location: 'Nice',
        latitude: undefined,
        longitude: undefined,
        userThresholds: undefined
      });
    });

    it('should monitor environment with coordinates', async () => {
      const mockResult = {
        timestamp: '2025-11-01T10:00:00Z',
        location: 'Nice',
        coordinates: {
          latitude: 43.7102,
          longitude: 7.2620
        },
        currentConditions: {
          aqi: 75,
          aqiLevel: 'Moderate',
          pollen: 5,
          temperature: 22,
          humidity: 60
        },
        alerts: [],
        aiAnalysis: {
          dangerousPatterns: [],
          contextualAlerts: [],
          preventiveActions: [],
          reasoning: 'Conditions normales'
        },
        healthImpact: {
          riskLevel: 'low',
          affectedGroups: [],
          symptoms: []
        }
      };

      (monitorEnvironment as jest.Mock).mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/api/agents/monitor/Nice?latitude=43.7102&longitude=7.2620')
        .expect(200);

      expect(response.body).toEqual(mockResult);
      expect(monitorEnvironment).toHaveBeenCalledWith({
        location: 'Nice',
        latitude: 43.7102,
        longitude: 7.2620,
        userThresholds: undefined
      });
    });

    it('should monitor environment with custom thresholds', async () => {
      const mockResult = {
        timestamp: '2025-11-01T10:00:00Z',
        location: 'Nice',
        currentConditions: {
          aqi: 75,
          aqiLevel: 'Moderate',
          pollen: 5,
          temperature: 22,
          humidity: 60
        },
        alerts: [],
        aiAnalysis: {
          dangerousPatterns: [],
          contextualAlerts: [],
          preventiveActions: [],
          reasoning: 'Conditions normales'
        },
        healthImpact: {
          riskLevel: 'low',
          affectedGroups: [],
          symptoms: []
        }
      };

      (monitorEnvironment as jest.Mock).mockResolvedValue(mockResult);

      const customThresholds = {
        aqiMax: 100,
        pollenMax: 7,
        temperatureMin: 10,
        temperatureMax: 30
      };

      const response = await request(app)
        .get('/api/agents/monitor/Nice')
        .send({ userThresholds: customThresholds })
        .expect(200);

      expect(response.body).toEqual(mockResult);
      expect(monitorEnvironment).toHaveBeenCalledWith({
        location: 'Nice',
        latitude: undefined,
        longitude: undefined,
        userThresholds: customThresholds
      });
    });

    it('should return 500 when monitoring fails', async () => {
      (monitorEnvironment as jest.Mock).mockRejectedValue(new Error('Monitoring failed'));

      const response = await request(app)
        .get('/api/agents/monitor/Nice')
        .expect(500);

      expect(response.body).toEqual({
        error: 'Monitoring failed'
      });
    });

    it('should handle invalid coordinates gracefully', async () => {
      const mockResult = {
        timestamp: '2025-11-01T10:00:00Z',
        location: 'Nice',
        currentConditions: {
          aqi: 75,
          aqiLevel: 'Moderate',
          pollen: 5,
          temperature: 22,
          humidity: 60
        },
        alerts: [],
        aiAnalysis: {
          dangerousPatterns: [],
          contextualAlerts: [],
          preventiveActions: [],
          reasoning: 'Conditions normales'
        },
        healthImpact: {
          riskLevel: 'low',
          affectedGroups: [],
          symptoms: []
        }
      };

      (monitorEnvironment as jest.Mock).mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/api/agents/monitor/Nice?latitude=invalid&longitude=invalid')
        .expect(200);

      // Invalid coordinates should be parsed as NaN, which becomes undefined
      expect(monitorEnvironment).toHaveBeenCalledWith(expect.objectContaining({
        location: 'Nice'
      }));
    });
  });

  describe('POST /api/agents/predict-risk', () => {
    it('should predict health risk for a given patientId', async () => {
      const mockPrediction = {
        scores: [{
          type: 'cardiac_risk',
          value: 0.8,
          explanation: 'Risk based on BP: 165/100 mmHg'
        }]
      };
      (predictHealthRisk as jest.Mock).mockResolvedValue(mockPrediction);

      const patientId = '60d5f3f77b8d9a001f8d3b8e';

      const response = await request(app)
        .post('/api/agents/predict-risk')
        .send({ patientId })
        .expect(200);

      expect(response.body).toEqual(mockPrediction);
      expect(predictHealthRisk).toHaveBeenCalledWith(patientId);
    });

    it('should return 400 when patientId is missing', async () => {
      const response = await request(app)
        .post('/api/agents/predict-risk')
        .send({})
        .expect(400);

      expect(response.body).toEqual({
        error: 'Missing required field: patientId'
      });
    });

    it('should return 500 when prediction fails', async () => {
      (predictHealthRisk as jest.Mock).mockRejectedValue(new Error('Prediction script failed'));

      const patientId = '60d5f3f77b8d9a001f8d3b8e';

      const response = await request(app)
        .post('/api/agents/predict-risk')
        .send({ patientId })
        .expect(500);

      expect(response.body).toEqual({
        error: 'Prediction script failed'
      });
    });
  });

  describe('POST /api/agents/collect', () => {
    it('should collect data with default number of patients', async () => {
      (runDataCollector as jest.Mock).mockResolvedValue({
        patientCount: 10,
        observationCount: 150
      });

      const response = await request(app)
        .post('/api/agents/collect')
        .send({})
        .expect(200);

      expect(response.body.message).toBe('Data collection process completed.');
      expect(response.body.patientCount).toBe(10);
      expect(response.body.observationCount).toBe(150);
      expect(runDataCollector).toHaveBeenCalledWith(10);
    });

    it('should collect data with custom number of patients', async () => {
      (runDataCollector as jest.Mock).mockResolvedValue({
        patientCount: 5,
        observationCount: 75
      });

      const response = await request(app)
        .post('/api/agents/collect')
        .send({ numPatients: 5 })
        .expect(200);

      expect(response.body.patientCount).toBe(5);
      expect(runDataCollector).toHaveBeenCalledWith(5);
    });

    it('should return 400 for invalid numPatients', async () => {
      const response = await request(app)
        .post('/api/agents/collect')
        .send({ numPatients: -5 })
        .expect(400);

      expect(response.body.error).toBe('Invalid numPatients provided.');
    });

    it('should return 400 for non-numeric numPatients', async () => {
      const response = await request(app)
        .post('/api/agents/collect')
        .send({ numPatients: 'invalid' })
        .expect(400);

      expect(response.body.error).toBe('Invalid numPatients provided.');
    });

    it('should return 500 when collection fails', async () => {
      (runDataCollector as jest.Mock).mockRejectedValue(new Error('Collection failed'));

      const response = await request(app)
        .post('/api/agents/collect')
        .send({ numPatients: 10 })
        .expect(500);

      expect(response.body.error).toBe('Collection failed');
    });
  });
});
