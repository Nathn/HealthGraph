import { Patient } from '../models/patient.model';
import mongoose from 'mongoose';
import { vertexAI } from '../config/vertexai';
import { analyzePatientPatterns } from './analyzer';
import { predictHealthRisk } from './predictor';

interface CareRecommendation {
  id: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: 'medication' | 'lifestyle' | 'monitoring' | 'consultation' | 'prevention';
  title: string;
  description: string;
  reasoning: string;
  expectedOutcome: string;
  timeframe: string;
}

interface FHIRCarePlan {
  resourceType: 'CarePlan';
  status: 'draft' | 'active' | 'on-hold' | 'revoked' | 'completed';
  intent: 'proposal' | 'plan' | 'order' | 'option';
  subject: {
    reference: string;
    display: string;
  };
  period?: {
    start: string;
    end?: string;
  };
  created: string;
  title: string;
  description: string;
  activity: Array<{
    detail: {
      kind: string;
      code: {
        text: string;
      };
      status: 'not-started' | 'scheduled' | 'in-progress' | 'on-hold' | 'completed' | 'cancelled';
      description: string;
      scheduledTiming?: {
        repeat?: {
          frequency?: number;
          period?: number;
          periodUnit?: 'h' | 'd' | 'wk' | 'mo';
        };
      };
    };
    outcomeReference?: Array<{
      display: string;
    }>;
  }>;
  goal?: Array<{
    description: {
      text: string;
    };
    priority: {
      text: string;
    };
  }>;
}

interface OrchestrationResult {
  patientId: string;
  patientName: string;
  timestamp: string;
  analysis: {
    summary: string;
    observationCount: number;
    period: {
      startDate: Date;
      endDate: Date;
    };
  };
  prediction: {
    riskScore: number;
    riskLevel: string;
    reasoning: string;
  };
  recommendations: CareRecommendation[];
  carePlan: FHIRCarePlan;
  nextReviewDate: string;
}

/**
 * Orchestrates care by combining analysis, predictions, and generating actionable recommendations
 * @param patientId The MongoDB _id of the patient
 * @returns A comprehensive care orchestration result with FHIR-compliant care plan
 */
export async function orchestrateCare(patientId: string): Promise<OrchestrationResult> {
  if (!mongoose.Types.ObjectId.isValid(patientId)) {
    throw new Error('Invalid patient ID format');
  }

  // 1. Fetch patient data
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw new Error(`Patient with ID ${patientId} not found`);
  }

  console.log(`🔄 Orchestrating care for patient: ${patient.name.first} ${patient.name.last}`);

  // 2. Run analysis and prediction in parallel
  console.log('📊 Running analysis and risk prediction...');
  const [analysisResult, predictionResult] = await Promise.all([
    analyzePatientPatterns(patientId),
    predictHealthRisk(patientId),
  ]);

  // 3. Generate personalized recommendations using AI
  console.log('💡 Generating personalized recommendations...');
  const recommendations = await generateRecommendations(
    patient,
    analysisResult,
    predictionResult,
  );

  // 4. Create FHIR-compliant care plan
  console.log('📋 Creating FHIR care plan...');
  const carePlan = createFHIRCarePlan(patient, recommendations, predictionResult);

  // 5. Calculate next review date based on risk level
  const nextReviewDate = calculateNextReviewDate(predictionResult.level);

  return {
    patientId: (patient as any)._id.toString(),
    patientName: `${patient.name.first} ${patient.name.last}`,
    timestamp: new Date().toISOString(),
    analysis: {
      summary: analysisResult.summary,
      observationCount: analysisResult.observationCount,
      period: analysisResult.analysisPeriod,
    },
    prediction: {
      riskScore: predictionResult.riskScore,
      riskLevel: predictionResult.level,
      reasoning: predictionResult.reasoning,
    },
    recommendations,
    carePlan,
    nextReviewDate,
  };
}

/**
 * Generates personalized recommendations using Vertex AI
 */
async function generateRecommendations(
  patient: any,
  analysis: any,
  prediction: any,
): Promise<CareRecommendation[]> {
  const generativeModel = vertexAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.4,
      topP: 0.8,
      maxOutputTokens: 4096,
    },
  });

  const age = patient.birthDate
    ? new Date().getFullYear() - new Date(patient.birthDate).getFullYear()
    : 'N/A';

  const prompt = `
You are a clinical care coordinator AI. Generate personalized health recommendations for a patient based on their health data.

PATIENT INFORMATION:
- Name: ${patient.name.first} ${patient.name.last}
- Age: ${age}
- Gender: ${patient.gender || 'N/A'}
- Known Conditions: ${patient.conditions.join(', ') || 'None'}
- Current Medications: ${patient.medications.join(', ') || 'None'}

CLINICAL ANALYSIS:
${analysis.summary}

RISK PREDICTION:
- Risk Score: ${prediction.riskScore.toFixed(2)} (${prediction.level})
- Reasoning: ${prediction.reasoning}

TASK:
Generate 4-6 personalized, actionable recommendations to improve the patient's health outcomes.
Consider their current conditions, risk level, and analysis patterns.

Categories: medication, lifestyle, monitoring, consultation, prevention
Priority levels: low, medium, high, urgent

Respond ONLY with valid JSON (no markdown, no backticks). Format:
{
  "recommendations": [
    {
      "priority": "high",
      "category": "monitoring",
      "title": "Brief title",
      "description": "Detailed actionable description",
      "reasoning": "Why this is recommended based on patient data",
      "expectedOutcome": "What we expect to achieve",
      "timeframe": "When to implement (e.g., 'Immediately', 'Within 48 hours', 'Weekly')"
    }
  ]
}

Guidelines:
- Be specific and actionable (not generic advice)
- Prioritize based on risk level (${prediction.level})
- Reference specific conditions or patterns from the data
- Include at least one urgent/high priority recommendation if risk is Medium or higher
- Balance preventive and reactive recommendations
`;

  try {
    const resp = await generativeModel.generateContent(prompt);
    const responseText = resp.response.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

    // Clean the response to ensure valid JSON
    let cleanedJson = responseText.trim();
    if (cleanedJson.startsWith('```')) {
      cleanedJson = cleanedJson
        .replace(/^```(?:json)?\n?/i, '')
        .replace(/\n?```$/, '')
        .trim();
    }

    const parsed = JSON.parse(cleanedJson);
    const recommendations: CareRecommendation[] = parsed.recommendations || [];

    // Add unique IDs to each recommendation
    return recommendations.map((rec, index) => ({
      ...rec,
      id: `rec-${Date.now()}-${index}`,
    }));
  } catch (error) {
    console.error('AI recommendation generation error:', error);
    // Return default recommendations based on risk level
    return getDefaultRecommendations(prediction.level, patient.conditions);
  }
}

/**
 * Creates a FHIR-compliant CarePlan resource
 */
function createFHIRCarePlan(
  patient: any,
  recommendations: CareRecommendation[],
  prediction: any,
): FHIRCarePlan {
  const now = new Date();
  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + 3); // 3-month care plan

  // Map recommendations to FHIR activities
  const activities = recommendations.map((rec) => {
    const activity: any = {
      detail: {
        kind: mapCategoryToFHIRKind(rec.category),
        code: {
          text: rec.title,
        },
        status: 'not-started',
        description: rec.description,
      },
    };

    // Add timing based on timeframe
    if (rec.timeframe.toLowerCase().includes('daily') || rec.timeframe.toLowerCase().includes('jour')) {
      activity.detail.scheduledTiming = {
        repeat: {
          frequency: 1,
          period: 1,
          periodUnit: 'd',
        },
      };
    } else if (rec.timeframe.toLowerCase().includes('weekly') || rec.timeframe.toLowerCase().includes('semaine')) {
      activity.detail.scheduledTiming = {
        repeat: {
          frequency: 1,
          period: 1,
          periodUnit: 'wk',
        },
      };
    }

    // Add expected outcome
    if (rec.expectedOutcome) {
      activity.outcomeReference = [
        {
          display: rec.expectedOutcome,
        },
      ];
    }

    return activity;
  });

  // Create goals based on risk level and recommendations
  const goals = [
    {
      description: {
        text: `Reduce health risk from ${prediction.level} level`,
      },
      priority: {
        text: prediction.level === 'Critical' || prediction.level === 'High' ? 'high-priority' : 'medium-priority',
      },
    },
    {
      description: {
        text: 'Improve overall health outcomes through preventive care',
      },
      priority: {
        text: 'medium-priority',
      },
    },
  ];

  // Add condition-specific goals
  if (patient.conditions && patient.conditions.length > 0) {
    goals.push({
      description: {
        text: `Manage chronic conditions: ${patient.conditions.slice(0, 2).join(', ')}`,
      },
      priority: {
        text: 'high-priority',
      },
    });
  }

  return {
    resourceType: 'CarePlan',
    status: 'active',
    intent: 'plan',
    subject: {
      reference: `Patient/${(patient as any)._id.toString()}`,
      display: `${patient.name.first} ${patient.name.last}`,
    },
    period: {
      start: now.toISOString(),
      end: endDate.toISOString(),
    },
    created: now.toISOString(),
    title: `Personalized Care Plan - ${prediction.level} Risk`,
    description: `AI-generated care plan based on patient analysis and ${prediction.level.toLowerCase()} risk prediction`,
    activity: activities,
    goal: goals,
  };
}

/**
 * Maps recommendation category to FHIR activity kind
 */
function mapCategoryToFHIRKind(category: string): string {
  const mapping: Record<string, string> = {
    medication: 'MedicationRequest',
    lifestyle: 'Task',
    monitoring: 'Observation',
    consultation: 'Appointment',
    prevention: 'Task',
  };
  return mapping[category] || 'Task';
}

/**
 * Calculates next review date based on risk level
 */
function calculateNextReviewDate(riskLevel: string): string {
  const now = new Date();
  let daysToAdd: number;

  switch (riskLevel) {
    case 'Critical':
      daysToAdd = 1; // Review tomorrow
      break;
    case 'High':
      daysToAdd = 3; // Review in 3 days
      break;
    case 'Medium':
      daysToAdd = 7; // Review in 1 week
      break;
    case 'Low':
    default:
      daysToAdd = 30; // Review in 1 month
      break;
  }

  const reviewDate = new Date(now);
  reviewDate.setDate(reviewDate.getDate() + daysToAdd);
  return reviewDate.toISOString();
}

/**
 * Provides default recommendations if AI generation fails
 */
function getDefaultRecommendations(
  riskLevel: string,
  conditions: string[],
): CareRecommendation[] {
  const recommendations: CareRecommendation[] = [];

  // High-priority monitoring for high-risk patients
  if (riskLevel === 'Critical' || riskLevel === 'High') {
    recommendations.push({
      id: `rec-default-${Date.now()}-1`,
      priority: 'urgent',
      category: 'monitoring',
      title: 'Intensifier la surveillance des signes vitaux',
      description: 'Mesurer quotidiennement la tension artérielle, la fréquence cardiaque et la température',
      reasoning: `Risque élevé détecté (${riskLevel})`,
      expectedOutcome: 'Détection précoce de toute détérioration',
      timeframe: 'Quotidiennement',
    });

    recommendations.push({
      id: `rec-default-${Date.now()}-2`,
      priority: 'high',
      category: 'consultation',
      title: 'Consultation médicale rapide',
      description: 'Prendre rendez-vous avec votre médecin traitant dans les 48 heures',
      reasoning: 'Niveau de risque nécessitant une évaluation professionnelle',
      expectedOutcome: 'Ajustement du traitement si nécessaire',
      timeframe: 'Dans les 48 heures',
    });
  }

  // Lifestyle recommendations
  recommendations.push({
    id: `rec-default-${Date.now()}-3`,
    priority: 'medium',
    category: 'lifestyle',
    title: 'Adopter une routine d\'activité physique adaptée',
    description: 'Pratiquer 30 minutes d\'activité physique modérée par jour (marche, vélo, natation)',
    reasoning: 'L\'activité physique améliore la santé cardiovasculaire et métabolique',
    expectedOutcome: 'Amélioration de la condition physique et réduction du risque',
    timeframe: 'Quotidiennement',
  });

  // Condition-specific recommendations
  if (conditions.length > 0) {
    recommendations.push({
      id: `rec-default-${Date.now()}-4`,
      priority: 'high',
      category: 'medication',
      title: 'Vérifier l\'adhésion au traitement',
      description: `Assurer la prise régulière des médicaments prescrits pour: ${conditions.slice(0, 2).join(', ')}`,
      reasoning: 'L\'adhésion thérapeutique est essentielle pour gérer les conditions chroniques',
      expectedOutcome: 'Meilleur contrôle des conditions existantes',
      timeframe: 'Quotidiennement',
    });
  }

  // Prevention
  recommendations.push({
    id: `rec-default-${Date.now()}-5`,
    priority: 'low',
    category: 'prevention',
    title: 'Maintenir une alimentation équilibrée',
    description: 'Privilégier les fruits, légumes, protéines maigres et limiter les aliments transformés',
    reasoning: 'Une alimentation saine prévient de nombreuses complications',
    expectedOutcome: 'Meilleur équilibre métabolique et réduction des risques',
    timeframe: 'Quotidiennement',
  });

  return recommendations;
}
