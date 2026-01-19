// Mock Mongoose models
jest.mock('../../models/patient.model');
jest.mock('../../models/observation.model');

// Mock Vertex AI client AVANT l'import
const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn(() => ({
  generateContent: mockGenerateContent
}));

jest.mock('../../config/vertexai', () => ({
  vertexAI: {
    getGenerativeModel: mockGetGenerativeModel
  }
}));

import { analyzePatientPatterns } from '../../agents/analyzer';
import { Patient } from '../../models/patient.model';
import { Observation } from '../../models/observation.model';
import mongoose from 'mongoose';

const mockPatientFindById = Patient.findById as jest.Mock;
const mockObservationFind = Observation.find as jest.Mock;

describe('Pattern Analyzer Agent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGenerateContent.mockClear();
  });

  it('should call Vertex AI and return an AI-generated summary', async () => {
    const patientId = new mongoose.Types.ObjectId().toString();
    const mockPatient = {
      _id: patientId,
      name: { first: 'John', last: 'Doe' },
      conditions: ['Hypertension'],
    };
    const mockObservations = [
      { type: 'Blood Pressure', value: 150, unit: 'mmHg', timestamp: new Date() },
    ];
    const mockAiResponse = 'The patient shows consistently high blood pressure readings, suggesting poorly controlled hypertension.';

    mockPatientFindById.mockResolvedValue(mockPatient);
    mockObservationFind.mockImplementation(() => ({
      sort: jest.fn().mockResolvedValue(mockObservations),
    }));
    mockGenerateContent.mockResolvedValue({
      response: {
        candidates: [{ content: { parts: [{ text: mockAiResponse }] } }],
      },
    });

    const result = await analyzePatientPatterns(patientId);

    expect(mockPatientFindById).toHaveBeenCalledWith(patientId);
    expect(mockObservationFind).toHaveBeenCalled();
    expect(mockGetGenerativeModel).toHaveBeenCalled();
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    expect(mockGenerateContent.mock.calls[0][0]).toContain('Hypertension');
    expect(mockGenerateContent.mock.calls[0][0]).toContain('Blood Pressure: 150 mmHg');
    
    expect(result.summary).toBe(mockAiResponse);
    expect(result.observationCount).toBe(1);
  });

  it('should return a standard message if no observations are found', async () => {
    const patientId = new mongoose.Types.ObjectId().toString();
    const mockPatient = {
      _id: patientId,
      name: { first: 'Jane', last: 'Doe' },
      conditions: [],
    };

    mockPatientFindById.mockResolvedValue(mockPatient);
    mockObservationFind.mockImplementation(() => ({
      sort: jest.fn().mockResolvedValue([]), // No observations
    }));

    const result = await analyzePatientPatterns(patientId);

    expect(mockGenerateContent).not.toHaveBeenCalled();
    expect(result.summary).toContain('No observations found');
    expect(result.observationCount).toBe(0);
  });

  it('should throw an error if patient ID is invalid', async () => {
    await expect(analyzePatientPatterns('invalid-id')).rejects.toThrow('Invalid patient ID format');
  });

  it('should throw an error if patient is not found', async () => {
    const patientId = new mongoose.Types.ObjectId().toString();
    mockPatientFindById.mockResolvedValue(null);
    await expect(analyzePatientPatterns(patientId)).rejects.toThrow('not found');
  });
});
