// backend/src/agents/environmental-monitor.ts
import { VertexAI } from '@google-cloud/vertexai';
import { OpenWeatherService, CurrentWeatherResponse } from '../services/environment/openweather.service';
import { WAQIService, AirQualityResponse } from '../services/environment/waqi.service';

interface MonitoringInput {
  location: string;
  latitude?: number;
  longitude?: number;
  userThresholds?: {
    aqiMax?: number;
    pollenMax?: number;
    temperatureMin?: number;
    temperatureMax?: number;
  };
}

interface EnvironmentalAlert {
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: 'air_quality' | 'pollen' | 'temperature' | 'combined';
  message: string;
  currentValue: number;
  threshold: number;
  unit: string;
}

interface MonitoringResult {
  timestamp: string;
  location: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  currentConditions: {
    aqi: number;
    aqiLevel: string;
    pollen: number;
    temperature: number;
    humidity: number;
    pollutants?: {
      pm25?: number;
      pm10?: number;
      o3?: number;
      no2?: number;
    };
  };
  alerts: EnvironmentalAlert[];
  aiAnalysis: {
    dangerousPatterns: string[];
    contextualAlerts: string[];
    preventiveActions: string[];
    reasoning: string;
  };
  healthImpact: {
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    affectedGroups: string[];
    symptoms: string[];
  };
}

// Seuils par défaut basés sur les standards de santé
const DEFAULT_THRESHOLDS = {
  aqiMax: 150, // AQI > 150 = Unhealthy
  pollenMax: 8, // Niveau de pollen élevé
  temperatureMin: 5, // < 5°C peut être problématique
  temperatureMax: 35 // > 35°C peut être dangereux
};

export class EnvironmentalMonitor {
  private vertexAI: VertexAI;
  private openWeatherService: OpenWeatherService;
  private waqiService: WAQIService;

  constructor() {
    // Initialiser Vertex AI
    this.vertexAI = new VertexAI({
      project: process.env.GCP_PROJECT_ID || 'sonorous-key-475111-j1',
      location: process.env.GCP_LOCATION || 'us-central1'
    });

    // Initialiser les services environnementaux
    const openWeatherKey = process.env.OPENWEATHER_API_KEY;
    const waqiKey = process.env.WAQI_API_KEY;

    if (!openWeatherKey) {
      throw new Error('OPENWEATHER_API_KEY is required');
    }
    if (!waqiKey) {
      throw new Error('WAQI_API_KEY is required');
    }

    this.openWeatherService = new OpenWeatherService(openWeatherKey);
    this.waqiService = new WAQIService(waqiKey);
  }

  /**
   * Surveille l'environnement en temps réel et génère des alertes intelligentes
   */
  async monitor(input: MonitoringInput): Promise<MonitoringResult> {
    try {
      // 1. Récupérer les données environnementales
      const environmentalData = await this.fetchEnvironmentalData(input);

      // 2. Détecter les alertes basées sur les seuils
      const thresholds = { ...DEFAULT_THRESHOLDS, ...input.userThresholds };
      const alerts = this.detectAlerts(environmentalData, thresholds);

      // 3. Analyser avec l'IA pour des insights contextuels
      const aiAnalysis = await this.analyzeWithAI(environmentalData, alerts);

      // 4. Construire le résultat final
      return {
        timestamp: new Date().toISOString(),
        location: input.location,
        coordinates: input.latitude && input.longitude ? {
          latitude: input.latitude,
          longitude: input.longitude
        } : undefined,
        currentConditions: environmentalData,
        alerts,
        aiAnalysis,
        healthImpact: this.assessHealthImpact(environmentalData, alerts)
      };
    } catch (error) {
      console.error('Environmental monitoring error:', error);
      throw new Error(`Failed to monitor environment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Récupère les données environnementales depuis les différents services
   */
  private async fetchEnvironmentalData(input: MonitoringInput): Promise<any> {
    let weatherData: CurrentWeatherResponse | null = null;
    let aqiData: AirQualityResponse | null = null;

    // Météo (température, humidité)
    if (input.latitude && input.longitude) {
      weatherData = await this.openWeatherService.getCurrentWeatherByCoords(input.latitude, input.longitude)
        .catch(err => {
          console.warn('OpenWeather API failed:', err.message);
          return null;
        });
      aqiData = await this.waqiService.getAirQualityByCoords(input.latitude, input.longitude)
        .catch(err => {
          console.warn('WAQI API failed:', err.message);
          return null;
        });
    } else {
      weatherData = await this.openWeatherService.getCurrentWeather(input.location)
        .catch(err => {
          console.warn('OpenWeather API failed:', err.message);
          return null;
        });
      aqiData = await this.waqiService.getAirQuality(input.location)
        .catch(err => {
          console.warn('WAQI API failed:', err.message);
          return null;
        });
    }

    // Extraire et normaliser les données
    const temperature = weatherData?.main?.temp || 20;
    const humidity = weatherData?.main?.humidity || 50;
    const aqi = aqiData?.data?.aqi || 50;
    const aqiLevel = this.getAQILevel(aqi);

    // Extraire les polluants si disponibles
    const pollutants: any = {};
    if (aqiData?.data?.iaqi) {
      pollutants.pm25 = aqiData.data.iaqi.pm25?.v;
      pollutants.pm10 = aqiData.data.iaqi.pm10?.v;
      pollutants.o3 = aqiData.data.iaqi.o3?.v;
      pollutants.no2 = aqiData.data.iaqi.no2?.v;
    }

    // Simuler le niveau de pollen (à remplacer par une vraie API si disponible)
    const pollen = this.estimatePollenLevel(temperature, humidity);

    return {
      aqi,
      aqiLevel,
      pollen,
      temperature,
      humidity,
      pollutants: Object.keys(pollutants).length > 0 ? pollutants : undefined
    };
  }

  /**
   * Détecte les alertes basées sur les seuils définis
   */
  private detectAlerts(data: any, thresholds: any): EnvironmentalAlert[] {
    const alerts: EnvironmentalAlert[] = [];

    // Alerte AQI
    if (data.aqi > thresholds.aqiMax) {
      alerts.push({
        severity: data.aqi > 200 ? 'critical' : data.aqi > 150 ? 'high' : 'medium',
        type: 'air_quality',
        message: `Air quality index (${data.aqi}) exceeds safe threshold`,
        currentValue: data.aqi,
        threshold: thresholds.aqiMax,
        unit: 'AQI'
      });
    }

    // Alerte pollen
    if (data.pollen > thresholds.pollenMax) {
      alerts.push({
        severity: data.pollen > 9 ? 'high' : 'medium',
        type: 'pollen',
        message: `Pollen level (${data.pollen}/10) is very high`,
        currentValue: data.pollen,
        threshold: thresholds.pollenMax,
        unit: 'level'
      });
    }

    // Alerte température basse
    if (data.temperature < thresholds.temperatureMin) {
      alerts.push({
        severity: data.temperature < 0 ? 'high' : 'medium',
        type: 'temperature',
        message: `Temperature (${data.temperature}°C) is dangerously low`,
        currentValue: data.temperature,
        threshold: thresholds.temperatureMin,
        unit: '°C'
      });
    }

    // Alerte température haute
    if (data.temperature > thresholds.temperatureMax) {
      alerts.push({
        severity: data.temperature > 40 ? 'critical' : 'high',
        type: 'temperature',
        message: `Temperature (${data.temperature}°C) is dangerously high`,
        currentValue: data.temperature,
        threshold: thresholds.temperatureMax,
        unit: '°C'
      });
    }

    // Alerte combinée (AQI élevé + température extrême)
    if (data.aqi > 100 && (data.temperature > 30 || data.temperature < 10)) {
      alerts.push({
        severity: 'high',
        type: 'combined',
        message: 'Combined risk: Poor air quality with extreme temperature',
        currentValue: data.aqi,
        threshold: 100,
        unit: 'combined'
      });
    }

    return alerts;
  }

  /**
   * Analyse les données avec Vertex AI pour générer des insights contextuels
   */
  private async analyzeWithAI(data: any, alerts: EnvironmentalAlert[]): Promise<any> {
    const model = this.vertexAI.preview.getGenerativeModel({
      model: 'gemini-2.0-flash-exp',
      generationConfig: {
        temperature: 0.3,
        topP: 0.8,
        maxOutputTokens: 2048,
      },
      systemInstruction: {
        role: 'system',
        parts: [{
          text: `You are an environmental health AI expert.
                 Analyze environmental data to detect dangerous patterns and generate contextual alerts.
                 CRITICAL: Respond ONLY with valid JSON, no markdown, no backticks, no explanations.
                 Format:
                 {
                   "dangerousPatterns": ["pattern1", "pattern2"],
                   "contextualAlerts": ["alert1", "alert2"],
                   "preventiveActions": ["action1", "action2"],
                   "reasoning": "brief explanation in French"
                 }`
        }]
      }
    });

    const prompt = `
DONNÉES ENVIRONNEMENTALES:
- AQI (Qualité de l'air): ${data.aqi} (${data.aqiLevel})
- Niveau de pollen: ${data.pollen}/10
- Température: ${data.temperature}°C
- Humidité: ${data.humidity}%
${data.pollutants ? `- Polluants: PM2.5=${data.pollutants.pm25 || 'N/A'}, PM10=${data.pollutants.pm10 || 'N/A'}, O3=${data.pollutants.o3 || 'N/A'}, NO2=${data.pollutants.no2 || 'N/A'}` : ''}

ALERTES DÉTECTÉES: ${alerts.length} alerte(s)
${alerts.map(a => `- ${a.type}: ${a.message}`).join('\n')}

Critères d'analyse:
1. Détecter les patterns dangereux (ex: AQI > 150 + pollen > 8)
2. Générer des alertes contextuelles pour les personnes vulnérables
3. Suggérer des actions préventives concrètes

Réponds UNIQUEMENT avec l'objet JSON, sans formatage markdown.
`;

    try {
      const result = await model.generateContent(prompt);
      const response = result.response;
      let responseText = response.candidates?.[0]?.content?.parts?.[0]?.text || '';
      
      console.log('Raw Gemini response:', responseText);
      
      // Nettoyer les backticks markdown si présents
      responseText = responseText.trim();
      if (responseText.startsWith('```')) {
        responseText = responseText
          .replace(/^```(?:json)?\n?/i, '')
          .replace(/\n?```$/, '');
        responseText = responseText.trim();
      }
      
      console.log('Cleaned response:', responseText);
      
      const analysis = JSON.parse(responseText);
      return analysis;
    } catch (error) {
      console.error('AI analysis error:', error);
      // Retourner une analyse par défaut en cas d'erreur
      return {
        dangerousPatterns: alerts.length > 0 ? ['Conditions environnementales défavorables détectées'] : [],
        contextualAlerts: alerts.map(a => a.message),
        preventiveActions: this.getDefaultPreventiveActions(alerts),
        reasoning: 'Analyse basée sur les seuils standards de santé environnementale'
      };
    }
  }

  /**
   * Évalue l'impact sur la santé
   */
  private assessHealthImpact(data: any, alerts: EnvironmentalAlert[]): any {
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
    const affectedGroups: string[] = [];
    const symptoms: string[] = [];

    // Déterminer le niveau de risque global
    if (alerts.some(a => a.severity === 'critical')) {
      riskLevel = 'critical';
    } else if (alerts.some(a => a.severity === 'high')) {
      riskLevel = 'high';
    } else if (alerts.some(a => a.severity === 'medium')) {
      riskLevel = 'medium';
    }

    // Groupes affectés selon les conditions
    if (data.aqi > 100) {
      affectedGroups.push('Personnes asthmatiques', 'Personnes âgées', 'Enfants');
      symptoms.push('Difficultés respiratoires', 'Irritation des yeux et de la gorge');
    }
    if (data.pollen > 7) {
      affectedGroups.push('Personnes allergiques');
      symptoms.push('Éternuements', 'Congestion nasale', 'Démangeaisons');
    }
    if (data.temperature > 35) {
      affectedGroups.push('Personnes âgées', 'Personnes cardiaques', 'Jeunes enfants');
      symptoms.push('Déshydratation', 'Coup de chaleur', 'Fatigue excessive');
    }
    if (data.temperature < 5) {
      affectedGroups.push('Personnes âgées', 'Sans-abris', 'Personnes fragiles');
      symptoms.push('Hypothermie', 'Engelures', 'Problèmes cardiovasculaires');
    }

    return {
      riskLevel,
      affectedGroups: [...new Set(affectedGroups)],
      symptoms: [...new Set(symptoms)]
    };
  }

  /**
   * Convertit l'AQI en niveau lisible
   */
  private getAQILevel(aqi: number): string {
    if (aqi <= 50) return 'Good';
    if (aqi <= 100) return 'Moderate';
    if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
    if (aqi <= 200) return 'Unhealthy';
    if (aqi <= 300) return 'Very Unhealthy';
    return 'Hazardous';
  }

  /**
   * Estime le niveau de pollen basé sur la température et l'humidité
   * (À remplacer par une vraie API de pollen si disponible)
   */
  private estimatePollenLevel(temperature: number, humidity: number): number {
    // Estimation simple: pollen élevé au printemps/été avec chaleur et faible humidité
    if (temperature > 15 && temperature < 25 && humidity < 60) {
      return Math.floor(Math.random() * 3) + 7; // 7-9
    }
    if (temperature > 10 && temperature < 30) {
      return Math.floor(Math.random() * 3) + 4; // 4-6
    }
    return Math.floor(Math.random() * 4); // 0-3
  }

  /**
   * Actions préventives par défaut
   */
  private getDefaultPreventiveActions(alerts: EnvironmentalAlert[]): string[] {
    const actions: string[] = [];

    if (alerts.some(a => a.type === 'air_quality')) {
      actions.push('Limiter les activités extérieures intenses');
      actions.push('Porter un masque respiratoire si nécessaire');
      actions.push('Utiliser un purificateur d\'air intérieur');
    }

    if (alerts.some(a => a.type === 'pollen')) {
      actions.push('Prendre vos antihistaminiques');
      actions.push('Garder les fenêtres fermées');
      actions.push('Se doucher en rentrant pour éliminer le pollen');
    }

    if (alerts.some(a => a.type === 'temperature' && a.currentValue > 30)) {
      actions.push('Rester hydraté');
      actions.push('Éviter l\'exposition au soleil aux heures chaudes');
      actions.push('Porter des vêtements légers');
    }

    if (alerts.some(a => a.type === 'temperature' && a.currentValue < 10)) {
      actions.push('Porter des vêtements chauds en couches');
      actions.push('Limiter le temps passé à l\'extérieur');
      actions.push('Protéger les extrémités (mains, pieds, tête)');
    }

    return actions;
  }
}

// Export de la fonction principale pour l'API
export async function monitorEnvironment(input: MonitoringInput): Promise<MonitoringResult> {
  const monitor = new EnvironmentalMonitor();
  return monitor.monitor(input);
}
