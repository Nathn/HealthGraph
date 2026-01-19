import { Router, Request, Response } from 'express';
import OpenAQService from '../../services/environment/openaq.service';

const router = Router();
const openaqService = new OpenAQService();

/**
 * GET /api/openaq/city/:city
 * Récupère la qualité de l'air pour une ville
 * Query params: country (optionnel)
 */
router.get('/city/:city', async (req: Request, res: Response) => {
  try {
    const { city } = req.params;
    const { country } = req.query;

    const data = await openaqService.getAirQualityByCity(
      city,
      country as string | undefined
    );

    // Calculer l'AQI si PM2.5 est disponible
    const pm25Measurement = data.measurements.find(m => m.parameter === 'pm25');
    let aqiInfo = null;
    if (pm25Measurement) {
      aqiInfo = OpenAQService.calculateAQI(pm25Measurement.value);
    }

    res.json({
      success: true,
      data: {
        ...data,
        aqi: aqiInfo,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/openaq/coords
 * Récupère la qualité de l'air par coordonnées
 * Query params: lat, lon, radius (optionnel, en mètres)
 */
router.get('/coords', async (req: Request, res: Response) => {
  try {
    const { lat, lon, radius } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: lat, lon',
      });
    }

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);
    const searchRadius = radius ? parseInt(radius as string) : 25000;

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid coordinates',
      });
    }

    const data = await openaqService.getAirQualityByCoords(
      latitude,
      longitude,
      searchRadius
    );

    // Calculer l'AQI si PM2.5 est disponible
    const pm25Measurement = data.measurements.find(m => m.parameter === 'pm25');
    let aqiInfo = null;
    if (pm25Measurement) {
      aqiInfo = OpenAQService.calculateAQI(pm25Measurement.value);
    }

    res.json({
      success: true,
      data: {
        ...data,
        aqi: aqiInfo,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/openaq/search
 * Recherche des stations de mesure
 * Query params: q (query), limit (optionnel)
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { q, limit } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: q (search query)',
      });
    }

    const searchLimit = limit ? parseInt(limit as string) : 10;
    const locations = await openaqService.searchLocations(q as string, searchLimit);

    res.json({
      success: true,
      data: {
        count: locations.length,
        locations,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/openaq/location/:id
 * Récupère les détails d'une station spécifique
 */
router.get('/location/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const locationId = parseInt(id);

    if (isNaN(locationId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid location ID',
      });
    }

    const location = await openaqService.getLocationById(locationId);

    res.json({
      success: true,
      data: location,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/openaq/countries
 * Récupère la liste des pays disponibles
 */
router.get('/countries', async (req: Request, res: Response) => {
  try {
    const countries = await openaqService.getCountries();

    res.json({
      success: true,
      data: {
        count: countries.length,
        countries,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/openaq/parameters
 * Récupère la liste des paramètres/polluants disponibles
 */
router.get('/parameters', async (req: Request, res: Response) => {
  try {
    const parameters = await openaqService.getParameters();

    res.json({
      success: true,
      data: {
        count: parameters.length,
        parameters,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/openaq/test
 * Test de connectivité à l'API OpenAQ
 */
router.get('/test', async (req: Request, res: Response) => {
  try {
    const isConnected = await openaqService.testConnection();

    if (isConnected) {
      res.json({
        success: true,
        message: 'OpenAQ API connection successful',
        info: {
          service: 'OpenAQ',
          apiUrl: 'https://api.openaq.org/v2',
          documentation: 'https://docs.openaq.org/',
          free: true,
          unlimited: true,
        },
      });
    } else {
      res.status(503).json({
        success: false,
        error: 'OpenAQ API connection failed',
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
