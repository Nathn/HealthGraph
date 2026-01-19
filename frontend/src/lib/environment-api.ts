/**
 * API client pour les données environnementales
 */

import apiClient, { ApiResponse } from './api-client';
import { WeatherData, WeatherForecast, AirQualityData, OpenAQData } from './types';

// ==================== Weather API ====================

/**
 * Récupère la météo actuelle par ville
 */
export async function getCurrentWeather(city: string, country?: string): Promise<WeatherData> {
  const response = await apiClient.get<ApiResponse<WeatherData>>('/api/weather/current', {
    city,
    ...(country && { country }),
  });
  return response.data!;
}

/**
 * Récupère la météo actuelle par coordonnées
 */
export async function getCurrentWeatherByCoords(
  lat: number,
  lon: number
): Promise<WeatherData> {
  const response = await apiClient.get<ApiResponse<WeatherData>>('/api/weather/current/coords', {
    lat,
    lon,
  });
  return response.data!;
}

/**
 * Récupère les prévisions météo sur 5 jours
 */
export async function getWeatherForecast(
  city: string,
  country?: string
): Promise<WeatherForecast> {
  const response = await apiClient.get<ApiResponse<WeatherForecast>>('/api/weather/forecast', {
    city,
    ...(country && { country }),
  });
  return response.data!;
}

/**
 * Récupère les prévisions par coordonnées
 */
export async function getWeatherForecastByCoords(
  lat: number,
  lon: number
): Promise<WeatherForecast> {
  const response = await apiClient.get<ApiResponse<WeatherForecast>>(
    '/api/weather/forecast/coords',
    {
      lat,
      lon,
    }
  );
  return response.data!;
}

/**
 * Teste la connexion à l'API OpenWeather
 */
export async function testWeatherConnection(): Promise<boolean> {
  const response = await apiClient.get<{ success: boolean }>('/api/weather/test');
  return response.success;
}

// ==================== Air Quality API (WAQI) ====================

/**
 * Récupère la qualité de l'air par ville
 */
export async function getAirQualityByCity(city: string): Promise<AirQualityData> {
  const response = await apiClient.get<ApiResponse<AirQualityData>>('/api/air-quality/city', {
    city,
  });
  return response.data!;
}

/**
 * Récupère la qualité de l'air par coordonnées
 */
export async function getAirQualityByCoords(lat: number, lon: number): Promise<AirQualityData> {
  const response = await apiClient.get<ApiResponse<AirQualityData>>('/api/air-quality/coords', {
    lat,
    lon,
  });
  return response.data!;
}

/**
 * Recherche des stations de mesure
 */
export async function searchAirQualityStations(keyword: string): Promise<any[]> {
  const response = await apiClient.get<ApiResponse<any[]>>('/api/air-quality/search', {
    keyword,
  });
  return response.data!;
}

/**
 * Récupère les données d'une station spécifique
 */
export async function getStationData(stationId: number): Promise<AirQualityData> {
  const response = await apiClient.get<ApiResponse<AirQualityData>>(
    `/api/air-quality/station/${stationId}`
  );
  return response.data!;
}

/**
 * Teste la connexion à l'API WAQI
 */
export async function testAirQualityConnection(): Promise<boolean> {
  const response = await apiClient.get<{ success: boolean }>('/api/air-quality/test');
  return response.success;
}

// ==================== OpenAQ API ====================

/**
 * Récupère les données OpenAQ par ville
 */
export async function getOpenAQByCity(city: string, country?: string): Promise<OpenAQData> {
  const response = await apiClient.get<OpenAQData>(`/api/openaq/city/${city}`, {
    ...(country && { country }),
  });
  return response;
}

/**
 * Récupère les données OpenAQ par coordonnées
 */
export async function getOpenAQByCoords(
  lat: number,
  lon: number,
  radius?: number
): Promise<OpenAQData> {
  const response = await apiClient.get<OpenAQData>('/api/openaq/coords', {
    lat,
    lon,
    ...(radius && { radius }),
  });
  return response;
}

/**
 * Recherche de stations OpenAQ
 */
export async function searchOpenAQStations(query: string, limit?: number): Promise<any[]> {
  const response = await apiClient.get<{ results: any[] }>('/api/openaq/search', {
    q: query,
    ...(limit && { limit }),
  });
  return response.results;
}

/**
 * Liste tous les pays disponibles dans OpenAQ
 */
export async function getOpenAQCountries(): Promise<any[]> {
  const response = await apiClient.get<{ results: any[] }>('/api/openaq/countries');
  return response.results;
}

/**
 * Liste tous les paramètres mesurés
 */
export async function getOpenAQParameters(): Promise<any[]> {
  const response = await apiClient.get<{ results: any[] }>('/api/openaq/parameters');
  return response.results;
}

/**
 * Teste la connexion à l'API OpenAQ
 */
export async function testOpenAQConnection(): Promise<boolean> {
  const response = await apiClient.get<{ status: string }>('/api/openaq/test');
  return response.status === 'ok';
}
