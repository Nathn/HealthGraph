// Mock Mongoose models
jest.mock('../../models/patient.model');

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

// Mock other agents
const mockAnalyzePatientPatterns = jest.fn();
const mockPredictHealthRisk = jest.fn();

jest.mock('../../agents/analyzer', () => ({
  analyzePatientPatterns: mockAnalyzePatientPatterns
}));

jest.mock('../../agents/predictor', () => ({
  predictHealthRisk: mockPredictHealthRisk
}));

import { orchestrateCare } from '../../agents/care-orchestrator';
import { Patient } from '../../models/patient.model';
import mongoose from 'mongoose';

const mockPatientFindById = Patient.findById as jest.Mock;

describe('Care Orchestrator Agent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGenerateContent.mockClear();
  });

  it('should orchestrate care successfully with AI-generated recommendations', async () => {
    const patientId = new mongoose.Types.ObjectId().toString();
    const mockPatient = {
      _id: patientId,
      name: { first: 'John', last: 'Doe' },
      birthDate: new Date('1970-01-01'),
      gender: 'male',
      conditions: ['Hypertension', 'Type 2 Diabetes'],
      medications: ['Metformin', 'Lisinopril'],
    };

    const mockAnalysis = {
      patientId,
      patientName: 'John Doe',
      analysisPeriod: {
        startDate: new Date('2023-01-01'),
        endDate: new Date('2023-04-01'),
      },
      observationCount: 50,
      summary: 'Patient shows consistently elevated blood pressure readings over the past 90 days.',
    };

    const mockPrediction = {
      riskScore: 0.65,
      level: 'High',
      reasoning: 'Elevated blood pressure combined with diabetes increases cardiovascular risk.',
    };

    const mockAiRecommendations = {
      recommendations: [
        {
          priority: 'high',
          category: 'monitoring',
          title: 'Monitor blood pressure daily',
          description: 'Take blood pressure readings twice daily and log the results',
          reasoning: 'Consistently elevated readings require close monitoring',
          expectedOutcome: 'Early detection of dangerous spikes',
          timeframe: 'Daily',
        },
        {
          priority: 'urgent',
          category: 'consultation',
          title: 'Schedule urgent cardiology consultation',
          description: 'Book an appointment with a cardiologist within 48 hours',
          reasoning: 'High cardiovascular risk requires specialist evaluation',
          expectedOutcome: 'Adjustment of treatment plan',
          timeframe: 'Within 48 hours',
        },
        {
          priority: 'medium',
          category: 'lifestyle',
          title: 'Reduce sodium intake',
          description: 'Limit daily sodium consumption to 2000mg or less',
          reasoning: 'Sodium reduction helps control blood pressure',
          expectedOutcome: 'Lower blood pressure readings',
          timeframe: 'Immediately',
        },
      ],
    };

    mockPatientFindById.mockResolvedValue(mockPatient);
    mockAnalyzePatientPatterns.mockResolvedValue(mockAnalysis);
    mockPredictHealthRisk.mockResolvedValue(mockPrediction);
    mockGenerateContent.mockResolvedValue({
      response: {
        candidates: [{ content: { parts: [{ text: JSON.stringify(mockAiRecommendations) }] } }],
      },
    });

    const result = await orchestrateCare(patientId);

    // Verify all agents were called
    expect(mockPatientFindById).toHaveBeenCalledWith(patientId);
    expect(mockAnalyzePatientPatterns).toHaveBeenCalledWith(patientId);
    expect(mockPredictHealthRisk).toHaveBeenCalledWith(patientId);
    expect(mockGetGenerativeModel).toHaveBeenCalled();
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);

    // Verify AI prompt contains patient data
    const aiPrompt = mockGenerateContent.mock.calls[0][0];
    expect(aiPrompt).toContain('John Doe');
    expect(aiPrompt).toContain('Hypertension');
    expect(aiPrompt).toContain('Type 2 Diabetes');
    expect(aiPrompt).toContain('0.65');
    expect(aiPrompt).toContain('High');

    // Verify result structure
    expect(result.patientId).toBe(patientId);
    expect(result.patientName).toBe('John Doe');
    expect(result.timestamp).toBeDefined();
    
    // Verify analysis data
    expect(result.analysis.summary).toBe(mockAnalysis.summary);
    expect(result.analysis.observationCount).toBe(50);
    
    // Verify prediction data
    expect(result.prediction.riskScore).toBe(0.65);
    expect(result.prediction.riskLevel).toBe('High');
    
    // Verify recommendations
    expect(result.recommendations).toHaveLength(3);
    expect(result.recommendations[0].title).toBe('Monitor blood pressure daily');
    expect(result.recommendations[1].priority).toBe('urgent');
    expect(result.recommendations.every(rec => rec.id)).toBe(true); // All have IDs
    
    // Verify FHIR care plan
    expect(result.carePlan.resourceType).toBe('CarePlan');
    expect(result.carePlan.status).toBe('active');
    expect(result.carePlan.intent).toBe('plan');
    expect(result.carePlan.subject.reference).toContain(patientId);
    expect(result.carePlan.subject.display).toBe('John Doe');
    expect(result.carePlan.activity).toHaveLength(3);
    expect(result.carePlan.goal).toBeDefined();
    expect(result.carePlan.goal?.length).toBeGreaterThan(0);
    
    // Verify next review date (should be approximately 3 days for High risk)
    expect(result.nextReviewDate).toBeDefined();
    const reviewDate = new Date(result.nextReviewDate);
    const now = new Date();
    const daysDiff = Math.floor((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    expect(daysDiff).toBeGreaterThanOrEqual(2);
    expect(daysDiff).toBeLessThanOrEqual(3);
  });

  it('should use default recommendations if AI generation fails', async () => {
    const patientId = new mongoose.Types.ObjectId().toString();
    const mockPatient = {
      _id: patientId,
      name: { first: 'Jane', last: 'Smith' },
      birthDate: new Date('1980-05-15'),
      gender: 'female',
      conditions: ['Asthma'],
      medications: ['Albuterol'],
    };

    const mockAnalysis = {
      patientId,
      patientName: 'Jane Smith',
      analysisPeriod: {
        startDate: new Date('2023-01-01'),
        endDate: new Date('2023-04-01'),
      },
      observationCount: 20,
      summary: 'Moderate asthma symptoms with occasional exacerbations.',
    };

    const mockPrediction = {
      riskScore: 0.35,
      level: 'Medium',
      reasoning: 'Asthma is generally well-controlled but requires monitoring.',
    };

    mockPatientFindById.mockResolvedValue(mockPatient);
    mockAnalyzePatientPatterns.mockResolvedValue(mockAnalysis);
    mockPredictHealthRisk.mockResolvedValue(mockPrediction);
    mockGenerateContent.mockRejectedValue(new Error('AI service unavailable'));

    const result = await orchestrateCare(patientId);

    // Should still return valid result with default recommendations
    expect(result.patientId).toBe(patientId);
    expect(result.recommendations).toBeDefined();
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.carePlan.resourceType).toBe('CarePlan');
    
    // Verify default recommendations are present
    const recTitles = result.recommendations.map(rec => rec.title.toLowerCase());
    expect(recTitles.some(title => 
      title.includes('surveillance') || 
      title.includes('monitoring') || 
      title.includes('activité') ||
      title.includes('alimentation')
    )).toBe(true);
  });

  it('should calculate correct next review date based on risk level', async () => {
    const patientId = new mongoose.Types.ObjectId().toString();
    const mockPatient = {
      _id: patientId,
      name: { first: 'Test', last: 'Patient' },
      birthDate: new Date('1990-01-01'),
      conditions: [],
      medications: [],
    };

    const mockAnalysis = {
      patientId,
      patientName: 'Test Patient',
      analysisPeriod: { startDate: new Date(), endDate: new Date() },
      observationCount: 10,
      summary: 'Test summary',
    };

    mockPatientFindById.mockResolvedValue(mockPatient);
    mockAnalyzePatientPatterns.mockResolvedValue(mockAnalysis);
    mockGenerateContent.mockResolvedValue({
      response: {
        candidates: [{ content: { parts: [{ text: '{"recommendations": []}' }] } }],
      },
    });

    // Test Critical risk - should be 1 day
    mockPredictHealthRisk.mockResolvedValue({
      riskScore: 0.9,
      level: 'Critical',
      reasoning: 'Critical condition',
    });
    let result = await orchestrateCare(patientId);
    let reviewDate = new Date(result.nextReviewDate);
    let now = new Date();
    let daysDiff = Math.floor((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    expect(daysDiff).toBe(1);

    // Test Low risk - should be 30 days
    jest.clearAllMocks();
    mockPatientFindById.mockResolvedValue(mockPatient);
    mockAnalyzePatientPatterns.mockResolvedValue(mockAnalysis);
    mockPredictHealthRisk.mockResolvedValue({
      riskScore: 0.15,
      level: 'Low',
      reasoning: 'Low risk',
    });
    mockGenerateContent.mockResolvedValue({
      response: {
        candidates: [{ content: { parts: [{ text: '{"recommendations": []}' }] } }],
      },
    });
    result = await orchestrateCare(patientId);
    reviewDate = new Date(result.nextReviewDate);
    now = new Date();
    daysDiff = Math.floor((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    expect(daysDiff).toBe(30);
  });

  it('should throw an error if patient ID is invalid', async () => {
    await expect(orchestrateCare('invalid-id')).rejects.toThrow('Invalid patient ID format');
  });

  it('should throw an error if patient is not found', async () => {
    const patientId = new mongoose.Types.ObjectId().toString();
    mockPatientFindById.mockResolvedValue(null);
    await expect(orchestrateCare(patientId)).rejects.toThrow('not found');
  });

  it('should include FHIR-compliant timing information in activities', async () => {
    const patientId = new mongoose.Types.ObjectId().toString();
    const mockPatient = {
      _id: patientId,
      name: { first: 'Test', last: 'User' },
      birthDate: new Date('1985-03-20'),
      conditions: ['Hypertension'],
      medications: ['Amlodipine'],
    };

    const mockAnalysis = {
      patientId,
      patientName: 'Test User',
      analysisPeriod: { startDate: new Date(), endDate: new Date() },
      observationCount: 30,
      summary: 'Test analysis',
    };

    const mockPrediction = {
      riskScore: 0.45,
      level: 'Medium',
      reasoning: 'Test reasoning',
    };

    const mockAiRecommendations = {
      recommendations: [
        {
          priority: 'high',
          category: 'monitoring',
          title: 'Daily blood pressure check',
          description: 'Monitor BP daily',
          reasoning: 'Important for control',
          expectedOutcome: 'Better management',
          timeframe: 'Daily',
        },
        {
          priority: 'medium',
          category: 'lifestyle',
          title: 'Weekly exercise routine',
          description: 'Exercise 3 times per week',
          reasoning: 'Improves cardiovascular health',
          expectedOutcome: 'Better fitness',
          timeframe: 'Weekly',
        },
      ],
    };

    mockPatientFindById.mockResolvedValue(mockPatient);
    mockAnalyzePatientPatterns.mockResolvedValue(mockAnalysis);
    mockPredictHealthRisk.mockResolvedValue(mockPrediction);
    mockGenerateContent.mockResolvedValue({
      response: {
        candidates: [{ content: { parts: [{ text: JSON.stringify(mockAiRecommendations) }] } }],
      },
    });

    const result = await orchestrateCare(patientId);

    // Verify FHIR timing information
    const dailyActivity = result.carePlan.activity.find(act => 
      act.detail.description.toLowerCase().includes('daily')
    );
    expect(dailyActivity?.detail.scheduledTiming).toBeDefined();
    expect(dailyActivity?.detail.scheduledTiming?.repeat?.periodUnit).toBe('d');

    const weeklyActivity = result.carePlan.activity.find(act => 
      act.detail.description.toLowerCase().includes('week')
    );
    expect(weeklyActivity?.detail.scheduledTiming).toBeDefined();
    expect(weeklyActivity?.detail.scheduledTiming?.repeat?.periodUnit).toBe('wk');
  });
});
