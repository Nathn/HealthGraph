import axios, { AxiosInstance } from 'axios';

/**
 * Service pour interagir avec l'API OpenWeatherMap
 * Documentation: https://openweathermap.org/api
 */
export class OpenWeatherService {
  private readonly apiKey: string;
  private readonly baseUrl: string = 'https://api.openweathermap.org/data/2.5';
  private readonly client: AxiosInstance;

  constructor(apiKey: string) {
    if (!apiKey || apiKey === 'your_openweather_key_here') {
      throw new Error('OpenWeather API key is required');
    }
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      params: {
        appid: this.apiKey,
        units: 'metric', // Celsius, km/h
        lang: 'fr'
      }
    });
  }

  /**
   * Récupère la météo actuelle pour une ville
   * @param city Nom de la ville (ex: "Paris", "Antibes")
   * @param country Code pays ISO 3166 (ex: "FR")
   */
  async getCurrentWeather(city: string, country?: string): Promise<CurrentWeatherResponse> {
    try {
      const query = country ? `${city},${country}` : city;
      const response = await this.client.get('/weather', {
        params: { q: query }
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenWeather API error: ${error.response?.data?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Récupère la météo actuelle par coordonnées géographiques
   * @param lat Latitude
   * @param lon Longitude
   */
  async getCurrentWeatherByCoords(lat: number, lon: number): Promise<CurrentWeatherResponse> {
    try {
      const response = await this.client.get('/weather', {
        params: { lat, lon }
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenWeather API error: ${error.response?.data?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Récupère les prévisions météo sur 5 jours (toutes les 3h)
   * @param city Nom de la ville
   * @param country Code pays ISO 3166
   */
  async getForecast(city: string, country?: string): Promise<ForecastResponse> {
    try {
      const query = country ? `${city},${country}` : city;
      const response = await this.client.get('/forecast', {
        params: { q: query }
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenWeather API error: ${error.response?.data?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Récupère les prévisions météo par coordonnées
   * @param lat Latitude
   * @param lon Longitude
   */
  async getForecastByCoords(lat: number, lon: number): Promise<ForecastResponse> {
    try {
      const response = await this.client.get('/forecast', {
        params: { lat, lon }
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenWeather API error: ${error.response?.data?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Teste la validité de la clé API
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.getCurrentWeather('Paris', 'FR');
      return true;
    } catch (error) {
      return false;
    }
  }
}

// Types pour les réponses de l'API
export interface CurrentWeatherResponse {
  coord: {
    lon: number;
    lat: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  base: string;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  visibility: number;
  wind: {
    speed: number;
    deg: number;
  };
  clouds: {
    all: number;
  };
  dt: number;
  sys: {
    type: number;
    id: number;
    country: string;
    sunrise: number;
    sunset: number;
  };
  timezone: number;
  id: number;
  name: string;
  cod: number;
}

export interface ForecastResponse {
  cod: string;
  message: number;
  cnt: number;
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
    clouds: {
      all: number;
    };
    wind: {
      speed: number;
      deg: number;
    };
    visibility: number;
    pop: number; // Probability of precipitation
    dt_txt: string;
  }>;
  city: {
    id: number;
    name: string;
    coord: {
      lat: number;
      lon: number;
    };
    country: string;
    population: number;
    timezone: number;
    sunrise: number;
    sunset: number;
  };
}
