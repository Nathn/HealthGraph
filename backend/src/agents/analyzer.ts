import { Patient, IPatient } from '../models/patient.model';
import { Observation } from '../models/observation.model';
import mongoose from 'mongoose';
import { vertexAI } from '../config/vertexai';

interface AnalysisResult {
  patientId: string;
  patientName: string;
  analysisPeriod: {
    startDate: Date;
    endDate: Date;
  };
  observationCount: number;
  summary: string;
}

/**
 * Analyzes a patient's observation patterns over the last 90 days using Vertex AI.
 * @param patientId The MongoDB _id of the patient.
 * @returns A promise that resolves with the analysis results.
 */
export async function analyzePatientPatterns(patientId: string): Promise<AnalysisResult> {
  if (!mongoose.Types.ObjectId.isValid(patientId)) {
    throw new Error('Invalid patient ID format');
  }

  // 1. Fetch patient data
  const patient: IPatient | null = await Patient.findById(patientId);
  if (!patient) {
    throw new Error(`Patient with ID ${patientId} not found`);
  }

  // 2. Define the analysis period (last 90 days)
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - 2200);

  // 3. Fetch patient's observations within the period
  const observations = await Observation.find({
    patientId: (patient as any)._id,
    timestamp: {
      $gte: startDate,
      $lte: endDate,
    },
  }).sort({ timestamp: 'desc' });

  const observationCount = observations.length;

  // 4. Perform AI-based analysis if observations exist
  let analysisSummary: string;
  if (observationCount > 0) {
    const generativeModel = vertexAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
    });

    // Construct a detailed prompt for the AI model
    const prompt = `
      Analyze the following patient data to identify trends, anomalies, or potential health risks.
      The patient has the following known conditions: ${patient.conditions.join(', ') || 'none'}.
      
      Here are the observations from the last 90 days:
      ${observations.map(obs => `- ${obs.type}: ${obs.value} ${obs.unit || ''} on ${obs.timestamp.toDateString()}`).join('\n')}
      
      Based on this data, provide a concise summary (2-3 sentences) of any notable patterns or potential concerns.
      For example, mention if a vital sign is consistently high, low, or erratic.
    `;

    try {
      const resp = await generativeModel.generateContent(prompt);
      analysisSummary = resp.response.candidates?.[0]?.content?.parts?.[0]?.text || 'No analysis could be generated.';
    } catch (error) {
      console.error('Vertex AI API error:', error);
      analysisSummary = 'AI analysis failed due to an external error.';
    }
  } else {
    analysisSummary = `No observations found for patient ${patient.name.first} ${patient.name.last} in the last 90 days.`;
  }

  return {
    patientId: (patient as any)._id.toString(),
    patientName: `${patient.name.first} ${patient.name.last}`,
    analysisPeriod: {
      startDate,
      endDate,
    },
    observationCount,
    summary: analysisSummary,
  };
}
