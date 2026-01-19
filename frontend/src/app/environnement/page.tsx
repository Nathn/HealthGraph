'use client';

import { useEffect, useState } from 'react';
import {
  getCurrentWeather,
  getWeatherForecast,
  getAirQualityByCity,
} from '@/lib/environment-api';
import { monitorEnvironment } from '@/lib/agents-api';
import { WeatherData, WeatherForecast, AirQualityData, EnvironmentalMonitoring } from '@/lib/types';
import LoadingSpinner, { LoadingCard } from '@/components/ui/LoadingSpinner';
import ErrorMessage from '@/components/ui/ErrorMessage';

export default function VueEnvironnement() {
  const [city, setCity] = useState('Paris');
  const [searchCity, setSearchCity] = useState('Paris'); // Ville actuellement recherchée
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<WeatherForecast | null>(null);
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null);
  const [aiAlerts, setAiAlerts] = useState<EnvironmentalMonitoring | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadEnvironmentData();
  }, [searchCity]); // Se déclenche seulement quand searchCity change

  const loadEnvironmentData = async () => {
    // Ignorer si la ville est vide ou trop courte
    if (!searchCity || searchCity.trim().length < 2) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [weatherData, forecastData, airQualityData, aiAlertsData] = await Promise.all([
        getCurrentWeather(searchCity, 'FR').catch((err) => {
          console.warn(`Météo non disponible pour ${searchCity}:`, err.message);
          return null;
        }),
        getWeatherForecast(searchCity, 'FR').catch((err) => {
          console.warn(`Prévisions non disponibles pour ${searchCity}:`, err.message);
          return null;
        }),
        getAirQualityByCity(searchCity).catch((err) => {
          console.warn(`Qualité de l'air non disponible pour ${searchCity}:`, err.message);
          return null;
        }),
        monitorEnvironment({ location: searchCity }).catch((err) => {
          console.warn(`Alertes IA non disponibles pour ${searchCity}:`, err.message);
          return null;
        }),
      ]);

      setWeather(weatherData);
      setForecast(forecastData);
      setAirQuality(airQualityData);
      setAiAlerts(aiAlertsData);

      // Vérifier si toutes les données ont échoué
      if (!weatherData && !forecastData && !airQualityData) {
        setError(`Aucune donnée disponible pour "${searchCity}". Vérifiez l'orthographe ou essayez une autre ville.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const getAQIColor = (aqi: number): string => {
    if (aqi <= 50) return 'bg-green-500';
    if (aqi <= 100) return 'bg-yellow-500';
    if (aqi <= 150) return 'bg-orange-500';
    if (aqi <= 200) return 'bg-red-500';
    if (aqi <= 300) return 'bg-purple-500';
    return 'bg-maroon-500';
  };

  const getAQILabel = (aqi: number): string => {
    if (aqi <= 50) return 'Bon';
    if (aqi <= 100) return 'Modéré';
    if (aqi <= 150) return 'Mauvais pour les groupes sensibles';
    if (aqi <= 200) return 'Mauvais';
    if (aqi <= 300) return 'Très mauvais';
    return 'Dangereux';
  };

  const getAQIBgClass = (aqi: number): string => {
    if (aqi <= 50) return 'bg-green-50 border-green-200';
    if (aqi <= 100) return 'bg-yellow-50 border-yellow-200';
    if (aqi <= 150) return 'bg-orange-50 border-orange-200';
    if (aqi <= 200) return 'bg-red-50 border-red-200';
    if (aqi <= 300) return 'bg-purple-50 border-purple-200';
    return 'bg-red-100 border-red-300';
  };

  const getAQITextClass = (aqi: number): string => {
    if (aqi <= 50) return 'text-green-800';
    if (aqi <= 100) return 'text-yellow-800';
    if (aqi <= 150) return 'text-orange-800';
    if (aqi <= 200) return 'text-red-800';
    if (aqi <= 300) return 'text-purple-800';
    return 'text-red-900';
  };

  const getWeatherIcon = (iconCode: string): string => {
    // Mapping des codes OpenWeather aux emojis
    const iconMap: { [key: string]: string } = {
      '01d': '☀️',
      '01n': '🌙',
      '02d': '⛅',
      '02n': '☁️',
      '03d': '☁️',
      '03n': '☁️',
      '04d': '☁️',
      '04n': '☁️',
      '09d': '🌧️',
      '09n': '🌧️',
      '10d': '🌦️',
      '10n': '🌧️',
      '11d': '⛈️',
      '11n': '⛈️',
      '13d': '❄️',
      '13n': '❄️',
      '50d': '🌫️',
      '50n': '🌫️',
    };
    return iconMap[iconCode] || '🌤️';
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Vue Environnement</h1>
          
          {/* Sélecteur de ville */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  setSearchCity(city); // Déclenche la recherche
                }
              }}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Ville..."
            />
            <button
              onClick={() => setSearchCity(city)} // Déclenche la recherche
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Rechercher
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6">
            <ErrorMessage message={error} onRetry={loadEnvironmentData} />
          </div>
        )}

        {/* Météo actuelle (widget) */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Météo actuelle</h2>
          {loading ? (
            <LoadingSpinner size="lg" />
          ) : weather ? (
            <div className="flex items-center gap-6">
              <div className="text-6xl">
                {weather.weather && weather.weather[0] 
                  ? getWeatherIcon(weather.weather[0].icon)
                  : '🌤️'}
              </div>
              <div>
                <p className="text-4xl font-bold text-gray-900 dark:text-white">
                  {Math.round(weather.main.temp)}°C
                </p>
                <p className="text-gray-600 dark:text-gray-300 capitalize">
                  {weather.weather && weather.weather[0] 
                    ? weather.weather[0].description 
                    : 'N/A'}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {weather.name || city}
                </p>
              </div>
              <div className="ml-auto text-right space-y-1">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Ressenti: {Math.round(weather.main.feels_like)}°C
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Humidité: {weather.main.humidity}%
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Vent: {Math.round(weather.wind.speed * 3.6)} km/h
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Pression: {weather.main.pressure} hPa
                </p>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">Données météo non disponibles</p>
          )}
        </div>

        {/* AQI avec code couleur */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Qualité de l'air (AQI)
          </h2>
          {loading ? (
            <LoadingSpinner size="lg" />
          ) : airQuality && airQuality.data ? (
            <>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="h-12 bg-gradient-to-r from-green-500 via-yellow-500 via-orange-500 to-red-500 rounded-full relative">
                    <div
                      className="absolute top-1/2 transform -translate-y-1/2 w-4 h-4 bg-white rounded-full border-2 border-gray-900 shadow-lg"
                      style={{
                        left: `${Math.min((airQuality.data.aqi / 300) * 100, 100)}%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex justify-between text-sm text-gray-600 dark:text-gray-300">
                <span>Bon</span>
                <span>Modéré</span>
                <span>Mauvais</span>
                <span>Très mauvais</span>
              </div>
              <div className={`mt-4 p-4 border rounded ${getAQIBgClass(airQuality.data.aqi)}`}>
                <p className={`${getAQITextClass(airQuality.data.aqi)} font-semibold`}>
                  AQI: {airQuality.data.aqi} - {getAQILabel(airQuality.data.aqi)}
                </p>
                {airQuality.aqiCategory && (
                  <p className={`text-sm ${getAQITextClass(airQuality.data.aqi)} mt-1`}>
                    {airQuality.aqiCategory.healthImplications}
                  </p>
                )}
                {airQuality.data.dominentpol && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                    Polluant dominant: {airQuality.data.dominentpol.toUpperCase()}
                  </p>
                )}
              </div>
              
              {/* Détails des polluants */}
              {airQuality.data.iaqi && Object.keys(airQuality.data.iaqi).length > 0 && (
                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(airQuality.data.iaqi).map(([key, data]) => (
                    <div
                      key={key}
                      className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 text-center"
                    >
                      <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">{key}</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">
                        {data.v.toFixed(1)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">
              Données de qualité de l'air non disponibles
            </p>
          )}
        </div>

        {/* Prévisions météo 5 jours */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Prévisions 5 jours
          </h2>
          {loading ? (
            <LoadingSpinner size="lg" />
          ) : forecast && forecast.list ? (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {forecast.list
                .filter((_, index) => index % 8 === 0) // Un point par jour (toutes les 24h)
                .slice(0, 5)
                .map((item, index) => (
                  <div
                    key={index}
                    className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 text-center"
                  >
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {new Date(item.dt * 1000).toLocaleDateString('fr-FR', {
                        weekday: 'short',
                        day: 'numeric',
                      })}
                    </p>
                    <div className="text-4xl my-2">
                      {item.weather && item.weather[0]
                        ? getWeatherIcon(item.weather[0].icon)
                        : '🌤️'}
                    </div>
                    <p className="text-lg font-bold text-gray-900 dark:text-white">
                      {Math.round(item.main.temp)}°C
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 capitalize mt-1">
                      {item.weather && item.weather[0] ? item.weather[0].description : 'N/A'}
                    </p>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">Prévisions non disponibles</p>
          )}
        </div>

        {/* Alertes contextuelles générées par IA */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Alertes contextuelles IA
          </h2>
          {loading ? (
            <LoadingSpinner size="lg" />
          ) : aiAlerts ? (
            <div className="space-y-4">
              {/* Niveau de risque global */}
              <div className={`p-4 rounded-lg border-2 ${
                aiAlerts.healthImpact.riskLevel === 'critical' ? 'bg-red-50 dark:bg-red-900/20 border-red-400' :
                aiAlerts.healthImpact.riskLevel === 'high' ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-400' :
                aiAlerts.healthImpact.riskLevel === 'medium' ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-400' :
                'bg-green-50 dark:bg-green-900/20 border-green-400'
              }`}>
                <p className="font-bold text-lg mb-2">
                  🎯 Niveau de risque: {
                    aiAlerts.healthImpact.riskLevel === 'critical' ? 'CRITIQUE' :
                    aiAlerts.healthImpact.riskLevel === 'high' ? 'ÉLEVÉ' :
                    aiAlerts.healthImpact.riskLevel === 'medium' ? 'MODÉRÉ' :
                    'FAIBLE'
                  }
                </p>
                {aiAlerts.healthImpact.affectedGroups.length > 0 && (
                  <p className="text-sm mb-2">
                    <strong>Groupes affectés:</strong> {aiAlerts.healthImpact.affectedGroups.join(', ')}
                  </p>
                )}
                {aiAlerts.healthImpact.symptoms.length > 0 && (
                  <p className="text-sm">
                    <strong>Symptômes possibles:</strong> {aiAlerts.healthImpact.symptoms.join(', ')}
                  </p>
                )}
              </div>

              {/* Alertes contextuelles de l'IA */}
              {aiAlerts.aiAnalysis.contextualAlerts.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-gray-900 dark:text-white">📢 Alertes:</h3>
                  {aiAlerts.aiAnalysis.contextualAlerts.map((alert, index) => (
                    <div key={index} className="p-3 bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-400 rounded">
                      <p className="text-sm text-blue-900 dark:text-blue-200">{alert}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions préventives */}
              {aiAlerts.aiAnalysis.preventiveActions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-gray-900 dark:text-white">💡 Actions préventives:</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {aiAlerts.aiAnalysis.preventiveActions.map((action, index) => (
                      <li key={index} className="text-sm text-gray-700 dark:text-gray-300">{action}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Analyse de l'IA */}
              {aiAlerts.aiAnalysis.reasoning && (
                <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    <strong>Analyse IA:</strong> {aiAlerts.aiAnalysis.reasoning}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 bg-gray-50 dark:bg-gray-700 border-l-4 border-gray-400 rounded">
              <p className="font-semibold text-gray-800 dark:text-gray-300">
                ℹ️ Aucune alerte
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-400 mt-1">
                Chargez les données environnementales pour voir les alertes contextuelles générées par l'IA.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
