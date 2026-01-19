import request from 'supertest';
import express from 'express';
import openaqRoutes from '../../api/routes/openaq.routes';

// Mock du service OpenAQService
jest.mock('../../services/environment/openaq.service', () => {
  const mockGetAirQualityByCity = jest.fn();
  const mockGetAirQualityByCoords = jest.fn();
  const mockSearchLocations = jest.fn();
  const mockGetLocationById = jest.fn();
  const mockGetCountries = jest.fn();
  const mockGetParameters = jest.fn();
  const mockTestConnection = jest.fn();

  const MockClass: any = jest.fn().mockImplementation(() => ({
    getAirQualityByCity: mockGetAirQualityByCity,
    getAirQualityByCoords: mockGetAirQualityByCoords,
    searchLocations: mockSearchLocations,
    getLocationById: mockGetLocationById,
    getCountries: mockGetCountries,
    getParameters: mockGetParameters,
    testConnection: mockTestConnection,
  }));

  // Mock de la méthode statique calculateAQI
  MockClass.calculateAQI = jest.fn().mockReturnValue({ aqi: 50, category: 'Good' });

  return MockClass;
});

describe('OpenAQ Routes', () => {
  let app: express.Express;
  let mockService: any;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/openaq', openaqRoutes);

    const OpenAQService = require('../../services/environment/openaq.service');
    mockService = new OpenAQService();
    jest.clearAllMocks();
  });

  describe('GET /api/openaq/city/:city', () => {
    it('devrait retourner les données pour une ville', async () => {
      const mockData = {
        location: 'Paris',
        city: 'Paris',
        country: 'FR',
        coordinates: { latitude: 48.8566, longitude: 2.3522 },
        measurements: [
          { parameter: 'pm25', value: 12.5, unit: 'µg/m³', lastUpdated: new Date() },
          { parameter: 'pm10', value: 25, unit: 'µg/m³', lastUpdated: new Date() },
        ],
      };

      mockService.getAirQualityByCity.mockResolvedValue(mockData);

      const res = await request(app).get('/api/openaq/city/Paris');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('location', 'Paris');
      expect(mockService.getAirQualityByCity).toHaveBeenCalledWith('Paris', undefined);
    });

    it('devrait accepter un paramètre country', async () => {
      const mockData = {
        location: 'Paris',
        city: 'Paris',
        country: 'FR',
        coordinates: { latitude: 48.8566, longitude: 2.3522 },
        measurements: [],
      };

      mockService.getAirQualityByCity.mockResolvedValue(mockData);

      const res = await request(app)
        .get('/api/openaq/city/Paris')
        .query({ country: 'FR' });

      expect(res.status).toBe(200);
      expect(mockService.getAirQualityByCity).toHaveBeenCalledWith('Paris', 'FR');
    });

    it('devrait calculer l\'AQI si PM2.5 est disponible', async () => {
      const mockData = {
        location: 'Paris',
        city: 'Paris',
        country: 'FR',
        coordinates: { latitude: 48.8566, longitude: 2.3522 },
        measurements: [
          { parameter: 'pm25', value: 35.5, unit: 'µg/m³', lastUpdated: new Date() },
        ],
      };

      mockService.getAirQualityByCity.mockResolvedValue(mockData);

      const res = await request(app).get('/api/openaq/city/Paris');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('aqi');
    });

    it('devrait gérer les erreurs', async () => {
      mockService.getAirQualityByCity.mockRejectedValue(new Error('City not found'));

      const res = await request(app).get('/api/openaq/city/InvalidCity');

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body).toHaveProperty('error');
    });
  });

  describe('GET /api/openaq/coords', () => {
    it('devrait valider les paramètres manquants', async () => {
      const res = await request(app).get('/api/openaq/coords');
      
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Missing required parameters');
    });

    it('devrait valider un seul paramètre manquant', async () => {
      const res = await request(app)
        .get('/api/openaq/coords')
        .query({ lat: '48.8566' });
      
      expect(res.status).toBe(400);
    });

    it('devrait valider les coordonnées invalides', async () => {
      const res = await request(app)
        .get('/api/openaq/coords')
        .query({ lat: 'invalid', lon: 'invalid' });
      
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Invalid coordinates');
    });

    it('devrait retourner les données par coordonnées', async () => {
      const mockData = {
        location: 'Station Paris',
        coordinates: { latitude: 48.8566, longitude: 2.3522 },
        measurements: [
          { parameter: 'pm25', value: 15, unit: 'µg/m³', lastUpdated: new Date() },
        ],
      };

      mockService.getAirQualityByCoords.mockResolvedValue(mockData);

      const res = await request(app)
        .get('/api/openaq/coords')
        .query({ lat: '48.8566', lon: '2.3522' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockService.getAirQualityByCoords).toHaveBeenCalledWith(48.8566, 2.3522, 25000);
    });

    it('devrait accepter un rayon personnalisé', async () => {
      const mockData = {
        location: 'Station',
        coordinates: { latitude: 48.8566, longitude: 2.3522 },
        measurements: [],
      };

      mockService.getAirQualityByCoords.mockResolvedValue(mockData);

      const res = await request(app)
        .get('/api/openaq/coords')
        .query({ lat: '48.8566', lon: '2.3522', radius: '50000' });

      expect(res.status).toBe(200);
      expect(mockService.getAirQualityByCoords).toHaveBeenCalledWith(48.8566, 2.3522, 50000);
    });

    it('devrait gérer les erreurs', async () => {
      mockService.getAirQualityByCoords.mockRejectedValue(new Error('No data'));

      const res = await request(app)
        .get('/api/openaq/coords')
        .query({ lat: '48.8566', lon: '2.3522' });

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/openaq/search', () => {
    it('devrait valider le paramètre q', async () => {
      const res = await request(app).get('/api/openaq/search');
      
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Missing required parameter: q');
    });

    it('devrait retourner les résultats de recherche', async () => {
      const mockLocations = [
        { id: 1, name: 'Paris Centre', city: 'Paris', country: 'FR' },
        { id: 2, name: 'Paris Nord', city: 'Paris', country: 'FR' },
      ];

      mockService.searchLocations.mockResolvedValue(mockLocations);

      const res = await request(app)
        .get('/api/openaq/search')
        .query({ q: 'Paris' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.count).toBe(2);
      expect(res.body.data.locations).toEqual(mockLocations);
      expect(mockService.searchLocations).toHaveBeenCalledWith('Paris', 10);
    });

    it('devrait accepter une limite personnalisée', async () => {
      mockService.searchLocations.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/openaq/search')
        .query({ q: 'Paris', limit: '20' });

      expect(res.status).toBe(200);
      expect(mockService.searchLocations).toHaveBeenCalledWith('Paris', 20);
    });

    it('devrait gérer les erreurs', async () => {
      mockService.searchLocations.mockRejectedValue(new Error('Search failed'));

      const res = await request(app)
        .get('/api/openaq/search')
        .query({ q: 'test' });

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/openaq/location/:id', () => {
    it('devrait valider l\'ID', async () => {
      const res = await request(app).get('/api/openaq/location/invalid');
      
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Invalid location ID');
    });

    it('devrait retourner les détails d\'une station', async () => {
      const mockLocation = {
        id: 123,
        name: 'Paris Centre',
        city: 'Paris',
        country: 'FR',
        coordinates: { latitude: 48.8566, longitude: 2.3522 },
      };

      mockService.getLocationById.mockResolvedValue(mockLocation);

      const res = await request(app).get('/api/openaq/location/123');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toEqual(mockLocation);
      expect(mockService.getLocationById).toHaveBeenCalledWith(123);
    });

    it('devrait gérer les erreurs', async () => {
      mockService.getLocationById.mockRejectedValue(new Error('Location not found'));

      const res = await request(app).get('/api/openaq/location/999');

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/openaq/countries', () => {
    it('devrait retourner la liste des pays', async () => {
      const mockCountries = [
        { code: 'FR', name: 'France', count: 100 },
        { code: 'US', name: 'United States', count: 500 },
      ];

      mockService.getCountries.mockResolvedValue(mockCountries);

      const res = await request(app).get('/api/openaq/countries');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.count).toBe(2);
      expect(res.body.data.countries).toEqual(mockCountries);
    });

    it('devrait gérer les erreurs', async () => {
      mockService.getCountries.mockRejectedValue(new Error('API error'));

      const res = await request(app).get('/api/openaq/countries');

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/openaq/parameters', () => {
    it('devrait retourner la liste des paramètres', async () => {
      const mockParameters = [
        { id: 1, name: 'pm25', displayName: 'PM2.5' },
        { id: 2, name: 'pm10', displayName: 'PM10' },
        { id: 3, name: 'o3', displayName: 'Ozone' },
      ];

      mockService.getParameters.mockResolvedValue(mockParameters);

      const res = await request(app).get('/api/openaq/parameters');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.count).toBe(3);
      expect(res.body.data.parameters).toEqual(mockParameters);
    });

    it('devrait gérer les erreurs', async () => {
      mockService.getParameters.mockRejectedValue(new Error('API error'));

      const res = await request(app).get('/api/openaq/parameters');

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/openaq/test', () => {
    it('devrait tester la connexion avec succès', async () => {
      mockService.testConnection.mockResolvedValue(true);

      const res = await request(app).get('/api/openaq/test');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('successful');
      expect(res.body).toHaveProperty('info');
    });

    it('devrait retourner 503 si la connexion échoue', async () => {
      mockService.testConnection.mockResolvedValue(false);

      const res = await request(app).get('/api/openaq/test');

      expect(res.status).toBe(503);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('failed');
    });

    it('devrait gérer les erreurs de connexion', async () => {
      mockService.testConnection.mockRejectedValue(new Error('Connection error'));

      const res = await request(app).get('/api/openaq/test');

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });
  });
});
