import { Observation } from '../models/observation.model';
import { Patient } from '../models/patient.model';
import mongoose from 'mongoose';
import { vertexAI } from '../config/vertexai';

interface RiskScore {
  riskScore: number; // A number from 0 to 1
  level: 'Low' | 'Medium' | 'High' | 'Critical';
  reasoning: string;
}

/**
 * Predicts health risks for a patient using a generative AI model.
 * The model can infer risks even with partial data.
 * @param patientId The MongoDB _id of the patient.
 * @returns A promise that resolves with the prediction results.
 */
export async function predictHealthRisk(patientId: string): Promise<RiskScore> {
  if (!mongoose.Types.ObjectId.isValid(patientId)) {
    throw new Error('Invalid patient ID format');
  }
  const patientObjectId = new mongoose.Types.ObjectId(patientId);

  // 1. Fetch patient and all available recent observations
  const [patient, observations] = await Promise.all([
    Patient.findById(patientObjectId),
    Observation.find({ patientId: patientObjectId })
      .sort({ timestamp: -1 })
      .limit(20), // Limit to the 20 most recent observations
  ]);

  if (!patient) {
    throw new Error(`Patient with ID ${patientId} not found`);
  }

  const age = patient.birthDate ? new Date().getFullYear() - new Date(patient.birthDate).getFullYear() : 'N/A';

  // 2. Construct a detailed prompt for the AI model
  const generativeModel = vertexAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
  });

  const observationsText = observations.length > 0
    ? `Latest observations:\n${observations.map(obs => `- ${obs.type}: ${obs.value} ${obs.unit || ''}`).join('\n')}`
    : 'No recent observations available.';

  const prompt = `
    You are a clinical risk assessment AI. Your task is to predict a 48-hour health risk score for a patient based on the available data. Provide your response ONLY in JSON format.

    Patient Data:
    - Age: ${age}
    - Known Conditions: ${patient.conditions.join(', ') || 'None'}
    - ${observationsText}

    Instructions:
    1. Analyze all the provided data, even if it is incomplete.
    2. Estimate a risk score from 0.0 (no risk) to 1.0 (maximum risk).
    3. Classify the risk into one of four levels: 'Low', 'Medium', 'High', or 'Critical'.
    4. Provide a brief, clear reasoning for your assessment based on the data.
    5. Respond with ONLY the following JSON structure, no extra text or markdown:
    {
      "riskScore": <number>,
      "level": "<string>",
      "reasoning": "<string>"
    }
  `;

  // 3. Call the AI model and parse the response
  try {
    const resp = await generativeModel.generateContent(prompt);
    const responseText = resp.response.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    
    // Clean the response to ensure it is valid JSON
    const cleanedJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const prediction: RiskScore = JSON.parse(cleanedJson);
    
    // Ensure the level is consistent with the riskScore
    // This prevents AI inconsistencies where level='Low' but score=0.9
    if (prediction.riskScore >= 0.75) {
      prediction.level = 'Critical';
    } else if (prediction.riskScore >= 0.5) {
      prediction.level = 'High';
    } else if (prediction.riskScore >= 0.25) {
      prediction.level = 'Medium';
    } else {
      prediction.level = 'Low';
    }
    
    return prediction;

  } catch (error) {
    console.error('Vertex AI prediction error:', error);
    throw new Error('Failed to get a prediction from the AI model.');
  }
}