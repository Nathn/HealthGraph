import request from 'supertest';
import express from 'express';
import airQualityRoutes from '../../api/routes/air-quality.routes';

// Mock du service WAQIService
jest.mock('../../services/environment', () => {
  const mockGetAirQuality = jest.fn();
  const mockGetAirQualityByCoords = jest.fn();
  const mockSearchStations = jest.fn();
  const mockGetStationById = jest.fn();
  const mockTestConnection = jest.fn();

  return {
    WAQIService: jest.fn().mockImplementation(() => ({
      getAirQuality: mockGetAirQuality,
      getAirQualityByCoords: mockGetAirQualityByCoords,
      searchStations: mockSearchStations,
      getStationById: mockGetStationById,
      testConnection: mockTestConnection,
    })),
  };
});

describe('Air Quality Routes', () => {
  let app: express.Express;
  let mockService: any;

  beforeAll(() => {
    process.env.WAQI_API_KEY = 'test_waqi_key';
  });

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/air-quality', airQualityRoutes);

    const { WAQIService } = require('../../services/environment');
    mockService = new WAQIService();
    jest.clearAllMocks();
  });

  afterAll(() => {
    delete process.env.WAQI_API_KEY;
  });

  describe('GET /api/air-quality/city', () => {
    it('devrait valider le paramètre city manquant', async () => {
      const res = await request(app).get('/api/air-quality/city');
      
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
      expect(res.body.error).toContain('Missing required parameter: city');
    });

    it('devrait retourner la qualité de l\'air pour une ville', async () => {
      const mockData = {
        status: 'ok',
        data: {
          aqi: 50,
          idx: 123,
          city: { name: 'Paris' },
          iaqi: { pm25: { v: 12 } },
        },
      };

      mockService.getAirQuality.mockResolvedValue(mockData);
      
      // Mock aussi getAQICategory
      const { WAQIService } = require('../../services/environment');
      WAQIService.getAQICategory = jest.fn().mockReturnValue('Good');

      const res = await request(app)
        .get('/api/air-quality/city')
        .query({ city: 'Paris' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('data');
      expect(mockService.getAirQuality).toHaveBeenCalledWith('Paris');
    });

    it('devrait gérer les erreurs du service', async () => {
      mockService.getAirQuality.mockRejectedValue(new Error('API error'));

      const res = await request(app)
        .get('/api/air-quality/city')
        .query({ city: 'InvalidCity' });

      expect(res.status).toBe(500);
      expect(res.body).toHaveProperty('error');
    });
  });

  describe('GET /api/air-quality/coords', () => {
    it('devrait valider les paramètres manquants', async () => {
      const res = await request(app).get('/api/air-quality/coords');
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Missing required parameters');
    });

    it('devrait valider un seul paramètre manquant', async () => {
      const res = await request(app)
        .get('/api/air-quality/coords')
        .query({ lat: '48.8566' });
      
      expect(res.status).toBe(400);
    });

    it('devrait retourner la qualité de l\'air par coordonnées', async () => {
      const mockData = {
        status: 'ok',
        data: {
          aqi: 45,
          idx: 456,
          city: { name: 'Paris' },
        },
      };

      mockService.getAirQualityByCoords.mockResolvedValue(mockData);
      
      const { WAQIService } = require('../../services/environment');
      WAQIService.getAQICategory = jest.fn().mockReturnValue('Good');

      const res = await request(app)
        .get('/api/air-quality/coords')
        .query({ lat: '48.8566', lon: '2.3522' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockService.getAirQualityByCoords).toHaveBeenCalledWith(48.8566, 2.3522);
    });

    it('devrait gérer les erreurs', async () => {
      mockService.getAirQualityByCoords.mockRejectedValue(new Error('Coords error'));

      const res = await request(app)
        .get('/api/air-quality/coords')
        .query({ lat: '48.8566', lon: '2.3522' });

      expect(res.status).toBe(500);
    });
  });

  describe('GET /api/air-quality/search', () => {
    it('devrait valider le paramètre keyword', async () => {
      const res = await request(app).get('/api/air-quality/search');
      
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Missing required parameter: keyword');
    });

    it('devrait rechercher des stations', async () => {
      const mockResults = {
        status: 'ok',
        data: [
          { uid: 123, station: { name: 'Paris Centre' } },
          { uid: 124, station: { name: 'Paris Nord' } },
        ],
      };

      mockService.searchStations.mockResolvedValue(mockResults);

      const res = await request(app)
        .get('/api/air-quality/search')
        .query({ keyword: 'Paris' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockService.searchStations).toHaveBeenCalledWith('Paris');
    });

    it('devrait gérer les erreurs de recherche', async () => {
      mockService.searchStations.mockRejectedValue(new Error('Search error'));

      const res = await request(app)
        .get('/api/air-quality/search')
        .query({ keyword: 'test' });

      expect(res.status).toBe(500);
    });
  });

  describe('GET /api/air-quality/station/:id', () => {
    it('devrait retourner les données d\'une station', async () => {
      const mockData = {
        status: 'ok',
        data: {
          aqi: 55,
          idx: 789,
          city: { name: 'Lyon' },
        },
      };

      mockService.getStationById.mockResolvedValue(mockData);
      
      const { WAQIService } = require('../../services/environment');
      WAQIService.getAQICategory = jest.fn().mockReturnValue('Moderate');

      const res = await request(app).get('/api/air-quality/station/789');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockService.getStationById).toHaveBeenCalledWith(789);
    });

    it('devrait gérer les erreurs de station', async () => {
      mockService.getStationById.mockRejectedValue(new Error('Station not found'));

      const res = await request(app).get('/api/air-quality/station/999');

      expect(res.status).toBe(500);
    });
  });

  describe('GET /api/air-quality/test', () => {
    it('devrait tester la connexion avec succès', async () => {
      mockService.testConnection.mockResolvedValue(true);

      const res = await request(app).get('/api/air-quality/test');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('successful');
    });

    it('devrait gérer une connexion échouée', async () => {
      mockService.testConnection.mockResolvedValue(false);

      const res = await request(app).get('/api/air-quality/test');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(false);
    });

    it('devrait gérer les erreurs de test', async () => {
      mockService.testConnection.mockRejectedValue(new Error('Connection error'));

      const res = await request(app).get('/api/air-quality/test');

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Configuration API Key', () => {
    it('devrait gérer une clé API manquante', async () => {
      const originalKey = process.env.WAQI_API_KEY;
      delete process.env.WAQI_API_KEY;

      const res = await request(app)
        .get('/api/air-quality/city')
        .query({ city: 'Paris' });

      expect(res.status).toBe(500);
      expect(res.body.error).toContain('API key not configured');

      process.env.WAQI_API_KEY = originalKey;
    });

    it('devrait gérer une clé API invalide', async () => {
      const originalKey = process.env.WAQI_API_KEY;
      process.env.WAQI_API_KEY = 'your_waqi_key_here';

      const res = await request(app)
        .get('/api/air-quality/city')
        .query({ city: 'Paris' });

      expect(res.status).toBe(500);
      expect(res.body.error).toContain('API key not configured');

      process.env.WAQI_API_KEY = originalKey;
    });
  });
});
