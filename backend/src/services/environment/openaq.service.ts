import axios, { AxiosInstance } from 'axios';

/**
 * Service pour interagir avec l'API OpenAQ
 * Documentation: https://docs.openaq.org/
 * 
 * OpenAQ fournit des données de qualité de l'air en temps réel provenant
 * de sources gouvernementales du monde entier.
 * 
 * Gratuit et illimité - Aucune clé API requise !
 */

// Types pour les réponses OpenAQ
export interface OpenAQLocation {
  id: number;
  country: string;
  city: string;
  name: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  isMobile: boolean;
  isAnalysis: boolean;
  parameters: Array<{
    id: number;
    name: string;
    units: string;
    lastValue: number;
    lastUpdated: string;
    firstUpdated: string;
  }>;
  sensors: any[];
}

export interface OpenAQMeasurement {
  locationId: number;
  location: string;
  parameter: string;
  value: number;
  date: {
    utc: string;
    local: string;
  };
  unit: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  country: string;
  city: string;
  isMobile: boolean;
  isAnalysis: boolean;
}

export interface OpenAQLatestResponse {
  meta: {
    name: string;
    license: string;
    website: string;
    page: number;
    limit: number;
    found: number;
  };
  results: OpenAQMeasurement[];
}

export interface OpenAQLocationResponse {
  meta: {
    name: string;
    license: string;
    website: string;
    page: number;
    limit: number;
    found: number;
  };
  results: OpenAQLocation[];
}

export interface AirQualityData {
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
}

class OpenAQService {
  private api: AxiosInstance;
  private baseURL = 'https://api.openaq.org/v3';
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.OPENAQ_API_KEY || '';
    
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Accept': 'application/json',
        'X-API-Key': this.apiKey,
      },
    });
  }

  /**
   * Récupère les dernières mesures de qualité de l'air pour une ville
   * Note: OpenAQ v3 ne supporte pas la recherche directe par nom de ville
   * Cette méthode retourne les dernières valeurs PM2.5 disponibles
   */
  async getAirQualityByCity(city: string, country?: string): Promise<AirQualityData> {
    try {
      // OpenAQ v3 utilise /parameters/{id}/latest pour les dernières valeurs
      // ID 2 = PM2.5
      const params: any = {
        limit: 100,
      };

      if (country) {
        params.countries = country;
      }

      const response = await this.api.get('/parameters/2/latest', { params });

      if (!response.data.results || response.data.results.length === 0) {
        throw new Error(`No air quality data found`);
      }

      // Prendre la première mesure disponible
      const firstResult = response.data.results[0];
      
      return {
        location: firstResult.location?.name || 'Unknown',
        city: city,
        country: country || firstResult.country?.name || 'Unknown',
        coordinates: {
          latitude: firstResult.coordinates?.latitude || 0,
          longitude: firstResult.coordinates?.longitude || 0,
        },
        measurements: [{
          parameter: 'pm25',
          value: firstResult.value,
          unit: firstResult.unit,
          lastUpdated: firstResult.datetime,
        }],
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenAQ API error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Récupère les dernières mesures de qualité de l'air par coordonnées
   * OpenAQ v3 utilise le format: longitude,latitude (inversé!)
   */
  async getAirQualityByCoords(
    latitude: number,
    longitude: number,
    radius: number = 25000 // 25km par défaut
  ): Promise<AirQualityData> {
    try {
      // Note: OpenAQ v3 utilise longitude,latitude (inversé!)
      const params = {
        coordinates: `${longitude},${latitude}`,
        radius,
        limit: 100,
      };

      const response = await this.api.get('/locations', { params });

      if (!response.data.results || response.data.results.length === 0) {
        throw new Error(`No air quality data found near coordinates: ${latitude}, ${longitude}`);
      }

      // Prendre la première location et récupérer ses dernières mesures
      const location = response.data.results[0];
      
      return {
        location: location.name,
        city: location.locality || 'Unknown',
        country: location.country?.name || 'Unknown',
        coordinates: {
          latitude: location.coordinates?.latitude || latitude,
          longitude: location.coordinates?.longitude || longitude,
        },
        measurements: location.sensors?.map((sensor: any) => ({
          parameter: sensor.parameter?.name || 'unknown',
          value: sensor.latest?.value || 0,
          unit: sensor.parameter?.units || '',
          lastUpdated: sensor.latest?.datetime || new Date().toISOString(),
        })) || [],
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenAQ API error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Recherche des stations de mesure
   * OpenAQ v3 recherche par nom de location
   */
  async searchLocations(query: string, limit: number = 10): Promise<OpenAQLocation[]> {
    try {
      const params = {
        name: query,
        limit,
      };

      const response = await this.api.get<OpenAQLocationResponse>('/locations', { params });
      return response.data.results;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenAQ API error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Récupère les détails d'une station spécifique
   * OpenAQ v3 utilise /locations/{id}
   */
  async getLocationById(locationId: number): Promise<OpenAQLocation> {
    try {
      const response = await this.api.get(`/locations/${locationId}`);

      if (!response.data) {
        throw new Error(`Location not found: ${locationId}`);
      }

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenAQ API error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Récupère les pays disponibles
   */
  async getCountries(): Promise<Array<{ code: string; name: string; count: number }>> {
    try {
      const response = await this.api.get('/countries', {
        params: { limit: 200, order_by: 'count', sort: 'desc' },
      });
      return response.data.results;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenAQ API error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Récupère les paramètres disponibles (polluants)
   */
  async getParameters(): Promise<Array<{ id: number; name: string; displayName: string; description: string }>> {
    try {
      const response = await this.api.get('/parameters');
      return response.data.results;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenAQ API error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Test de connexion à l'API
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await this.api.get('/locations', { params: { limit: 1 } });
      return response.status === 200 && response.data.results && response.data.results.length > 0;
    } catch (error) {
      console.error('OpenAQ test connection error:', error);
      return false;
    }
  }

  /**
   * Groupe les mesures par location pour retourner les données les plus récentes
   */
  private groupMeasurementsByLocation(measurements: OpenAQMeasurement[]): AirQualityData {
    if (measurements.length === 0) {
      throw new Error('No measurements to group');
    }

    // Utiliser la première mesure pour les métadonnées
    const firstMeasurement = measurements[0];

    // Grouper toutes les mesures par paramètre
    const measurementsByParam = new Map<string, OpenAQMeasurement>();
    
    for (const measurement of measurements) {
      // Garder la mesure la plus récente pour chaque paramètre
      const existing = measurementsByParam.get(measurement.parameter);
      if (!existing || new Date(measurement.date.utc) > new Date(existing.date.utc)) {
        measurementsByParam.set(measurement.parameter, measurement);
      }
    }

    return {
      location: firstMeasurement.location,
      city: firstMeasurement.city,
      country: firstMeasurement.country,
      coordinates: {
        latitude: firstMeasurement.coordinates.latitude,
        longitude: firstMeasurement.coordinates.longitude,
      },
      measurements: Array.from(measurementsByParam.values()).map(m => ({
        parameter: m.parameter,
        value: m.value,
        unit: m.unit,
        lastUpdated: m.date.utc,
      })),
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Calcule un AQI simplifié basé sur les mesures PM2.5
   * Note: Utilise l'échelle US EPA
   */
  static calculateAQI(pm25: number): { aqi: number; category: string; healthImplications: string; color: string } {
    let aqi: number;
    let category: string;
    let healthImplications: string;
    let color: string;

    if (pm25 <= 12.0) {
      aqi = Math.round((50 / 12.0) * pm25);
      category = 'Good';
      healthImplications = 'Air quality is satisfactory';
      color = '#00E400';
    } else if (pm25 <= 35.4) {
      aqi = Math.round(((100 - 51) / (35.4 - 12.1)) * (pm25 - 12.1) + 51);
      category = 'Moderate';
      healthImplications = 'Acceptable for most people';
      color = '#FFFF00';
    } else if (pm25 <= 55.4) {
      aqi = Math.round(((150 - 101) / (55.4 - 35.5)) * (pm25 - 35.5) + 101);
      category = 'Unhealthy for Sensitive Groups';
      healthImplications = 'Sensitive groups may experience health effects';
      color = '#FF7E00';
    } else if (pm25 <= 150.4) {
      aqi = Math.round(((200 - 151) / (150.4 - 55.5)) * (pm25 - 55.5) + 151);
      category = 'Unhealthy';
      healthImplications = 'Everyone may experience health effects';
      color = '#FF0000';
    } else if (pm25 <= 250.4) {
      aqi = Math.round(((300 - 201) / (250.4 - 150.5)) * (pm25 - 150.5) + 201);
      category = 'Very Unhealthy';
      healthImplications = 'Health alert: everyone may experience serious effects';
      color = '#8F3F97';
    } else {
      aqi = Math.round(((500 - 301) / (500.4 - 250.5)) * (pm25 - 250.5) + 301);
      category = 'Hazardous';
      healthImplications = 'Health warning of emergency conditions';
      color = '#7E0023';
    }

    return { aqi, category, healthImplications, color };
  }
}

export default OpenAQService;
