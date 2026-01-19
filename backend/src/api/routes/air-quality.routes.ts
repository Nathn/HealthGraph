import { Router, Request, Response } from 'express';
import { WAQIService } from '../../services/environment';

const router = Router();

/**
 * Initialise le service WAQI avec la clé API
 */
const getWAQIService = (): WAQIService => {
  const apiKey = process.env.WAQI_API_KEY;
  console.log(`[Air Quality Route] WAQI_API_KEY from env: ${apiKey ? apiKey.substring(0, 10) + '...' : 'NOT SET'}`);
  if (!apiKey || apiKey === 'your_waqi_key_here') {
    throw new Error('WAQI API key not configured');
  }
  return new WAQIService(apiKey);
};

/**
 * GET /api/air-quality/city
 * Récupère la qualité de l'air pour une ville
 * Query params: city
 */
router.get('/city', async (req: Request, res: Response) => {
  try {
    const { city } = req.query;

    if (!city) {
      return res.status(400).json({
        error: 'Missing required parameter: city'
      });
    }

    const service = getWAQIService();
    const airQuality = await service.getAirQuality(city as string);

    // Ajouter l'interprétation de l'AQI
    const category = WAQIService.getAQICategory(airQuality.data.aqi);

    res.json({
      success: true,
      data: {
        ...airQuality,
        aqiCategory: category
      }
    });
  } catch (error) {
    console.error('Error fetching air quality:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch air quality data'
    });
  }
});

/**
 * GET /api/air-quality/coords
 * Récupère la qualité de l'air par coordonnées
 * Query params: lat, lon
 */
router.get('/coords', async (req: Request, res: Response) => {
  try {
    const { lat, lon } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({
        error: 'Missing required parameters: lat, lon'
      });
    }

    const service = getWAQIService();
    const airQuality = await service.getAirQualityByCoords(
      parseFloat(lat as string),
      parseFloat(lon as string)
    );

    // Ajouter l'interprétation de l'AQI
    const category = WAQIService.getAQICategory(airQuality.data.aqi);

    res.json({
      success: true,
      data: {
        ...airQuality,
        aqiCategory: category
      }
    });
  } catch (error) {
    console.error('Error fetching air quality by coords:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch air quality data'
    });
  }
});

/**
 * GET /api/air-quality/search
 * Recherche les stations de mesure
 * Query params: keyword
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { keyword } = req.query;

    if (!keyword) {
      return res.status(400).json({
        error: 'Missing required parameter: keyword'
      });
    }

    const service = getWAQIService();
    const results = await service.searchStations(keyword as string);

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('Error searching stations:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to search stations'
    });
  }
});

/**
 * GET /api/air-quality/station/:id
 * Récupère les données d'une station spécifique
 * Params: id
 */
router.get('/station/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        error: 'Missing required parameter: id'
      });
    }

    const service = getWAQIService();
    const stationData = await service.getStationById(parseInt(id));

    // Ajouter l'interprétation de l'AQI
    const category = WAQIService.getAQICategory(stationData.data.aqi);

    res.json({
      success: true,
      data: {
        ...stationData,
        aqiCategory: category
      }
    });
  } catch (error) {
    console.error('Error fetching station data:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch station data'
    });
  }
});

/**
 * GET /api/air-quality/test
 * Teste la connexion à l'API WAQI
 */
router.get('/test', async (req: Request, res: Response) => {
  try {
    const service = getWAQIService();
    const isValid = await service.testConnection();

    res.json({
      success: isValid,
      message: isValid ? 'WAQI API connection successful' : 'WAQI API connection failed'
    });
  } catch (error) {
    console.error('Error testing WAQI connection:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to test connection'
    });
  }
});

export default router;
