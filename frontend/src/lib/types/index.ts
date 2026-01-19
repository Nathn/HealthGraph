/**
 * Types partagés pour l'application HealthGraph AI
 */

// ==================== Patient Types ====================

export interface Patient {
  _id: string;
  fhirId: string;
  name: {
    first: string;
    last: string;
  };
  birthDate: string;
  gender: string;
  allergies: string[];
  conditions: string[];
  medications: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Observation {
  _id: string;
  patientId: string;
  fhirId: string;
  type: string;
  category: string;
  value: number;
  unit: string;
  effectiveDateTime: string;
  status: string;
  interpretation?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== Weather Types ====================

export interface WeatherData {
  coord?: {
    lon: number;
    lat: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  wind: {
    speed: number;
    deg: number;
  };
  clouds?: {
    all: number;
  };
  dt: number;
  name: string;
}

export interface WeatherForecast {
  city: {
    id: number;
    name: string;
    coord: {
      lat: number;
      lon: number;
    };
    country: string;
  };
  list: Array<{
    dt: number;
    main: {
      temp: number;
      feels_like: number;
      temp_min: number;
      temp_max: number;
      pressure: number;
      humidity: number;
    };
    weather: Array<{
      id: number;
      main: string;
      description: string;
      icon: string;
    }>;
    dt_txt: string;
  }>;
}

// ==================== Air Quality Types ====================

export interface AirQualityData {
  status: string;
  data: {
    aqi: number;
    idx: number;
    city: {
      name: string;
      geo: [number, number];
      url?: string;
    };
    dominentpol?: string;
    iaqi?: {
      [key: string]: {
        v: number;
      };
    };
    time: {
      s: string;
      tz: string;
      v: number;
    };
    forecast?: {
      daily?: any;
    };
  };
  aqiCategory?: AQICategory;
}

export interface AQICategory {
  level: 'Good' | 'Moderate' | 'Unhealthy for Sensitive Groups' | 'Unhealthy' | 'Very Unhealthy' | 'Hazardous';
  color: string;
  healthImplications: string;
  cautionaryStatement: string;
}

export interface OpenAQData {
  location: string;
  city: string;
  country: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  measurements: Array<{
    parameter: string;
    value: number;
    unit: string;
    lastUpdated: string;
  }>;
  timestamp: string;
  aqi?: number;
}

// ==================== Agent Types ====================

export interface HealthRiskPrediction {
  patientId?: string;
  riskScore: number;
  riskLevel?: 'low' | 'moderate' | 'medium' | 'high' | 'critical';
  level?: 'Low' | 'Medium' | 'High' | 'Critical'; // Backend format
  reasoning?: string;
  factors?: Array<{
    name: string;
    impact: number;
    description: string;
  }>;
  recommendations?: string[] | any[];
  confidence?: number;
  timestamp?: string;
}

export interface EnvironmentalAlert {
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: 'air_quality' | 'pollen' | 'temperature' | 'combined';
  message: string;
  currentValue: number;
  threshold: number;
  unit: string;
}

export interface EnvironmentalMonitoring {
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

export interface PatternAnalysis {
  patientId: string;
  patterns: Array<{
    type: string;
    description: string;
    confidence: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  }>;
  correlations: Array<{
    factor1: string;
    factor2: string;
    strength: number;
    type: 'positive' | 'negative';
  }>;
  insights: string[];
  timestamp: string;
}

export interface CareOrchestration {
  patientId: string;
  patientName: string;
  timestamp: string;
  analysis: {
    summary: string;
    observationCount: number;
    period: {
      startDate: string;
      endDate: string;
    };
  };
  prediction: HealthRiskPrediction;
  recommendations: string[];
  carePlan: any; // FHIR CarePlan resource
  nextReviewDate: string;
}

// ==================== UI Helper Types ====================

export interface LoadingState {
  isLoading: boolean;
  error?: string;
}

export interface TimelineEvent {
  date: string;
  type: string;
  value: number;
  unit?: string;
  status?: string;
}

export interface ChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    borderColor?: string;
    backgroundColor?: string;
  }>;
}
