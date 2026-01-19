import { Router, Request, Response } from 'express';
import { OpenWeatherService } from '../../services/environment';

const router = Router();

/**
 * Initialise le service OpenWeather avec la clé API
 */
const getOpenWeatherService = (): OpenWeatherService => {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey || apiKey === 'your_openweather_key_here') {
    throw new Error('OpenWeather API key not configured');
  }
  return new OpenWeatherService(apiKey);
};

/**
 * GET /api/weather/current
 * Récupère la météo actuelle pour une ville
 * Query params: city, country (optional)
 */
router.get('/current', async (req: Request, res: Response) => {
  try {
    const { city, country } = req.query;

    if (!city) {
      return res.status(400).json({
        error: 'Missing required parameter: city'
      });
    }

    const service = getOpenWeatherService();
    const weather = await service.getCurrentWeather(
      city as string,
      country as string | undefined
    );

    res.json({
      success: true,
      data: weather
    });
  } catch (error) {
    console.error('Error fetching current weather:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch weather data'
    });
  }
});

/**
 * GET /api/weather/current/coords
 * Récupère la météo actuelle par coordonnées
 * Query params: lat, lon
 */
router.get('/current/coords', async (req: Request, res: Response) => {
  try {
    const { lat, lon } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({
        error: 'Missing required parameters: lat, lon'
      });
    }

    const service = getOpenWeatherService();
    const weather = await service.getCurrentWeatherByCoords(
      parseFloat(lat as string),
      parseFloat(lon as string)
    );

    res.json({
      success: true,
      data: weather
    });
  } catch (error) {
    console.error('Error fetching current weather by coords:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch weather data'
    });
  }
});

/**
 * GET /api/weather/forecast
 * Récupère les prévisions météo sur 5 jours
 * Query params: city, country (optional)
 */
router.get('/forecast', async (req: Request, res: Response) => {
  try {
    const { city, country } = req.query;

    if (!city) {
      return res.status(400).json({
        error: 'Missing required parameter: city'
      });
    }

    const service = getOpenWeatherService();
    const forecast = await service.getForecast(
      city as string,
      country as string | undefined
    );

    res.json({
      success: true,
      data: forecast
    });
  } catch (error) {
    console.error('Error fetching forecast:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch forecast data'
    });
  }
});

/**
 * GET /api/weather/forecast/coords
 * Récupère les prévisions météo par coordonnées
 * Query params: lat, lon
 */
router.get('/forecast/coords', async (req: Request, res: Response) => {
  try {
    const { lat, lon } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({
        error: 'Missing required parameters: lat, lon'
      });
    }

    const service = getOpenWeatherService();
    const forecast = await service.getForecastByCoords(
      parseFloat(lat as string),
      parseFloat(lon as string)
    );

    res.json({
      success: true,
      data: forecast
    });
  } catch (error) {
    console.error('Error fetching forecast by coords:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch forecast data'
    });
  }
});

/**
 * GET /api/weather/test
 * Teste la connexion à l'API OpenWeather
 */
router.get('/test', async (req: Request, res: Response) => {
  try {
    const service = getOpenWeatherService();
    const isValid = await service.testConnection();

    res.json({
      success: isValid,
      message: isValid ? 'OpenWeather API connection successful' : 'OpenWeather API connection failed'
    });
  } catch (error) {
    console.error('Error testing OpenWeather connection:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to test connection'
    });
  }
});

export default router;
