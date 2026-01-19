import axios, { AxiosInstance } from 'axios';
import * as dns from 'dns';

// Configurer Node.js pour utiliser les DNS du système et résoudre IPv4 en priorité
dns.setDefaultResultOrder('ipv4first');

/**
 * Service pour interagir avec l'API World Air Quality Index (WAQI)
 * Documentation: https://aqicn.org/api/
 */
export class WAQIService {
  private readonly apiKey: string;
  private readonly baseUrl: string = 'https://api.waqi.info';
  private readonly client: AxiosInstance;

  constructor(apiKey: string) {
    if (!apiKey || apiKey === 'your_waqi_key_here') {
      throw new Error('WAQI API key is required');
    }
    console.log(`[WAQI Service] Initialized with API key: ${apiKey.substring(0, 10)}...`);
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      validateStatus: () => true,
      httpsAgent: new (require('https').Agent)({
        rejectUnauthorized: false,
        family: 4 // Forcer IPv4
      })
    });
  }

  /**
   * Récupère la qualité de l'air en temps réel pour une ville
   * @param city Nom de la ville
   */
  async getAirQuality(city: string): Promise<AirQualityResponse> {
    try {
      console.log(`[WAQI Service] Fetching air quality for city: ${city}`);
      console.log(`[WAQI Service] Request URL: ${this.baseUrl}/feed/${encodeURIComponent(city)}/`);
      
      const response = await this.client.get(`/feed/${encodeURIComponent(city)}/`, {
        params: { token: this.apiKey }
      });

      console.log(`[WAQI Service] Response status: ${response.status}`);
      console.log(`[WAQI Service] Response data status: ${response.data?.status}`);

      if (response.data.status !== 'ok') {
        throw new Error(response.data.data || 'Invalid response from WAQI API');
      }

      return response.data;
    } catch (error) {
      console.error(`[WAQI Service] Caught error:`, error);
      if (axios.isAxiosError(error)) {
        const errorMsg = error.response?.data?.message || error.response?.statusText || error.message;
        console.error(`WAQI API error for city "${city}":`, {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          message: error.message,
          url: error.config?.url,
          fullError: JSON.stringify(error, Object.getOwnPropertyNames(error))
        });
        throw new Error(`WAQI API error: ${errorMsg}`);
      }
      console.error(`WAQI unexpected error for city "${city}":`, error);
      throw error;
    }
  }

  /**
   * Récupère la qualité de l'air par coordonnées géographiques
   * @param lat Latitude
   * @param lon Longitude
   */
  async getAirQualityByCoords(lat: number, lon: number): Promise<AirQualityResponse> {
    try {
      const response = await this.client.get(`/feed/geo:${lat};${lon}/`, {
        params: { token: this.apiKey }
      });

      if (response.data.status !== 'ok') {
        throw new Error(response.data.data || 'Invalid response from WAQI API');
      }

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`WAQI API error: ${error.response?.data?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Recherche les stations de mesure à proximité
   * @param keyword Mot-clé de recherche (ville, pays, etc.)
   */
  async searchStations(keyword: string): Promise<SearchResponse> {
    try {
      const response = await this.client.get('/search/', {
        params: { 
          token: this.apiKey,
          keyword
        }
      });

      if (response.data.status !== 'ok') {
        throw new Error(response.data.data || 'Invalid response from WAQI API');
      }

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`WAQI API error: ${error.response?.data?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Récupère les données d'une station spécifique par son ID
   * @param stationId ID de la station
   */
  async getStationById(stationId: number): Promise<AirQualityResponse> {
    try {
      const response = await this.client.get(`/feed/@${stationId}/`, {
        params: { token: this.apiKey }
      });

      if (response.data.status !== 'ok') {
        throw new Error(response.data.data || 'Invalid response from WAQI API');
      }

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`WAQI API error: ${error.response?.data?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Teste la validité de la clé API
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.getAirQuality('Paris');
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Interprète l'indice AQI en catégorie
   */
  static getAQICategory(aqi: number): AQICategory {
    if (aqi <= 50) return { level: 'Good', color: 'green', description: 'Air quality is satisfactory' };
    if (aqi <= 100) return { level: 'Moderate', color: 'yellow', description: 'Air quality is acceptable' };
    if (aqi <= 150) return { level: 'Unhealthy for Sensitive Groups', color: 'orange', description: 'Members of sensitive groups may experience health effects' };
    if (aqi <= 200) return { level: 'Unhealthy', color: 'red', description: 'Everyone may begin to experience health effects' };
    if (aqi <= 300) return { level: 'Very Unhealthy', color: 'purple', description: 'Health alert: everyone may experience more serious health effects' };
    return { level: 'Hazardous', color: 'maroon', description: 'Health warnings of emergency conditions' };
  }
}

// Types pour les réponses de l'API
export interface AirQualityResponse {
  status: string;
  data: {
    aqi: number;
    idx: number;
    attributions: Array<{
      url: string;
      name: string;
    }>;
    city: {
      geo: [number, number];
      name: string;
      url: string;
    };
    dominentpol: string;
    iaqi: {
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
      daily: {
        [key: string]: Array<{
          avg: number;
          day: string;
          max: number;
          min: number;
        }>;
      };
    };
  };
}

export interface SearchResponse {
  status: string;
  data: Array<{
    uid: number;
    aqi: string;
    time: {
      tz: string;
      stime: string;
      vtime: number;
    };
    station: {
      name: string;
      geo: [number, number];
      url: string;
    };
  }>;
}

export interface AQICategory {
  level: string;
  color: string;
  description: string;
}
