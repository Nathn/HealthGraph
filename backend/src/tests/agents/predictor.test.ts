import { predictHealthRisk } from '../../agents/predictor';
import { mockGenerateContent } from '../../tests/__mocks__/@google-cloud/vertexai';
import { Patient } from '../../models/patient.model';
import { Observation } from '../../models/observation.model';
import mongoose from 'mongoose';

// Mock the models
jest.mock('../../models/patient.model');
jest.mock('../../models/observation.model');

describe('Predictor Agent - Vertex AI Integration', () => {
  const mockPatientId = new mongoose.Types.ObjectId().toString();
  const mockPatientObjectId = new mongoose.Types.ObjectId(mockPatientId);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('predictHealthRisk', () => {
    it('should predict low risk for healthy patient with good observations', async () => {
      const mockResponse = {
        riskScore: 0.25,
        level: 'Low' as const,
        reasoning: 'All environmental factors are within safe limits'
      };

      (Patient.findById as jest.Mock).mockResolvedValueOnce({
        _id: mockPatientObjectId,
        birthDate: new Date('1990-01-01'),
        conditions: []
      });

      (Observation.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([
          { type: 'Blood Pressure', value: '120/80', unit: 'mmHg' },
          { type: 'Heart Rate', value: '70', unit: 'bpm' }
        ])
      });

      mockGenerateContent.mockResolvedValueOnce({
        response: {
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify(mockResponse)
              }]
            }
          }]
        }
      });

      const result = await predictHealthRisk(mockPatientId);

      expect(result.riskScore).toBe(0.25);
      expect(result.level).toBe('Medium'); // Backend validation: 0.25 >= 0.25 → Medium
      expect(result.reasoning).toContain('safe limits');
    });

    it('should predict high risk for patient with chronic conditions and poor observations', async () => {
      const mockResponse = {
        riskScore: 0.85,
        level: 'High' as const,
        reasoning: 'High blood pressure combined with asthma poses significant respiratory risk'
      };

      (Patient.findById as jest.Mock).mockResolvedValueOnce({
        _id: mockPatientObjectId,
        birthDate: new Date('1980-01-01'),
        conditions: ['asthma', 'hypertension']
      });

      (Observation.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([
          { type: 'Blood Pressure', value: '160/100', unit: 'mmHg' },
          { type: 'Oxygen Saturation', value: '92', unit: '%' }
        ])
      });

      mockGenerateContent.mockResolvedValueOnce({
        response: {
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify(mockResponse)
              }]
            }
          }]
        }
      });

      const result = await predictHealthRisk(mockPatientId);

      expect(result.riskScore).toBe(0.85);
      expect(result.level).toBe('Critical'); // Backend validation: 0.85 >= 0.75 → Critical
      expect(result.reasoning).toContain('respiratory risk');
    });

    it('should handle patient without observations', async () => {
      const mockResponse = {
        riskScore: 0.3,
        level: 'Low' as const,
        reasoning: 'Limited data available, assuming baseline risk'
      };

      (Patient.findById as jest.Mock).mockResolvedValueOnce({
        _id: mockPatientObjectId,
        birthDate: new Date('1995-01-01'),
        conditions: []
      });

      (Observation.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      mockGenerateContent.mockResolvedValueOnce({
        response: {
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify(mockResponse)
              }]
            }
          }]
        }
      });

      const result = await predictHealthRisk(mockPatientId);

      expect(result.riskScore).toBe(0.3);
      expect(result.level).toBe('Medium'); // Backend validation: 0.3 >= 0.25 → Medium
    });

    it('should handle response with markdown code blocks', async () => {
      const mockResponse = {
        riskScore: 0.4,
        level: 'Low' as const,
        reasoning: 'All normal'
      };

      (Patient.findById as jest.Mock).mockResolvedValueOnce({
        _id: mockPatientObjectId,
        birthDate: new Date('1990-01-01'),
        conditions: []
      });

      (Observation.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      mockGenerateContent.mockResolvedValueOnce({
        response: {
          candidates: [{
            content: {
              parts: [{
                text: '```json\n' + JSON.stringify(mockResponse) + '\n```'
              }]
            }
          }]
        }
      });

      const result = await predictHealthRisk(mockPatientId);

      expect(result.riskScore).toBe(0.4);
      expect(result.level).toBe('Medium'); // Backend validation: 0.4 >= 0.25 → Medium
    });

    it('should throw error for invalid patient ID format', async () => {
      await expect(predictHealthRisk('invalid-id')).rejects.toThrow('Invalid patient ID format');
    });

    it('should throw error when patient not found', async () => {
      (Patient.findById as jest.Mock).mockResolvedValueOnce(null);

      await expect(predictHealthRisk(mockPatientId)).rejects.toThrow(`Patient with ID ${mockPatientId} not found`);
    });

    it('should handle AI model errors gracefully', async () => {
      (Patient.findById as jest.Mock).mockResolvedValueOnce({
        _id: mockPatientObjectId,
        birthDate: new Date('1990-01-01'),
        conditions: []
      });

      (Observation.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      mockGenerateContent.mockRejectedValueOnce(new Error('API connection failed'));

      await expect(predictHealthRisk(mockPatientId)).rejects.toThrow('Failed to get a prediction from the AI model');
    });

    it('should handle invalid JSON response', async () => {
      (Patient.findById as jest.Mock).mockResolvedValueOnce({
        _id: mockPatientObjectId,
        birthDate: new Date('1990-01-01'),
        conditions: []
      });

      (Observation.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      mockGenerateContent.mockResolvedValueOnce({
        response: {
          candidates: [{
            content: {
              parts: [{
                text: 'This is not valid JSON'
              }]
            }
          }]
        }
      });

      await expect(predictHealthRisk(mockPatientId)).rejects.toThrow('Failed to get a prediction from the AI model');
    });

    it('should include patient age in the prompt', async () => {
      const mockResponse = {
        riskScore: 0.5,
        level: 'Medium' as const,
        reasoning: 'Age-related risk factors'
      };

      (Patient.findById as jest.Mock).mockResolvedValueOnce({
        _id: mockPatientObjectId,
        birthDate: new Date('1950-01-01'),
        conditions: ['hypertension']
      });

      (Observation.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      mockGenerateContent.mockResolvedValueOnce({
        response: {
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify(mockResponse)
              }]
            }
          }]
        }
      });

      await predictHealthRisk(mockPatientId);

      expect(mockGenerateContent).toHaveBeenCalled();
      const callArgs = mockGenerateContent.mock.calls[0][0];
      expect(callArgs).toContain('Age:');
    });

    it('should include patient conditions in the prompt', async () => {
      const mockResponse = {
        riskScore: 0.7,
        level: 'High' as const,
        reasoning: 'Multiple chronic conditions'
      };

      (Patient.findById as jest.Mock).mockResolvedValueOnce({
        _id: mockPatientObjectId,
        birthDate: new Date('1960-01-01'),
        conditions: ['diabetes', 'hypertension', 'asthma']
      });

      (Observation.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      mockGenerateContent.mockResolvedValueOnce({
        response: {
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify(mockResponse)
              }]
            }
          }]
        }
      });

      await predictHealthRisk(mockPatientId);

      expect(mockGenerateContent).toHaveBeenCalled();
      const callArgs = mockGenerateContent.mock.calls[0][0];
      expect(callArgs).toContain('diabetes, hypertension, asthma');
    });
  });
});
