import request from 'supertest';
import express, { Express } from 'express';
import weatherRoutes from '../../api/routes/weather.routes';
import airQualityRoutes from '../../api/routes/air-quality.routes';
import openaqRoutes from '../../api/routes/openaq.routes';

/**
 * Tests d'intégration pour toutes les routes API
 * Ces tests vérifient que les routes sont correctement montées et accessibles
 */
describe('API Integration Tests', () => {
  let app: Express;

  beforeAll(() => {
    // Configuration des variables d'environnement pour les tests
    process.env.WAQI_API_KEY = 'test_waqi_key';
    process.env.OPENWEATHER_API_KEY = 'test_openweather_key';
  });

  beforeEach(() => {
    // Créer une nouvelle instance de l'application
    app = express();
    app.use(express.json());
    app.use('/api/weather', weatherRoutes);
    app.use('/api/air-quality', airQualityRoutes);
    app.use('/api/openaq', openaqRoutes);
  });

  describe('Route Mounting', () => {
    it('devrait monter les routes weather correctement', async () => {
      const response = await request(app).get('/api/weather/test');
      // On s'attend à une réponse (pas 404)
      expect(response.status).not.toBe(404);
    });

    it('devrait monter les routes air-quality correctement', async () => {
      const response = await request(app).get('/api/air-quality/test');
      // On s'attend à une réponse (pas 404)
      expect(response.status).not.toBe(404);
    });

    it('devrait monter les routes openaq correctement', async () => {
      const response = await request(app).get('/api/openaq/test');
      // On s'attend à une réponse (pas 404)
      expect(response.status).not.toBe(404);
    });
  });

  describe('Non-existent Routes', () => {
    it('devrait retourner 404 pour une route inexistante', async () => {
      const response = await request(app).get('/api/nonexistent');
      expect(response.status).toBe(404);
    });

    it('devrait retourner 404 pour un sous-chemin inexistant', async () => {
      const response = await request(app).get('/api/weather/nonexistent');
      expect(response.status).toBe(404);
    });
  });

  describe('API Response Format', () => {
    it('les réponses devraient être au format JSON', async () => {
      const routes = [
        '/api/weather/test',
        '/api/air-quality/test',
        '/api/openaq/test',
      ];

      for (const route of routes) {
        const response = await request(app).get(route);
        expect(response.headers['content-type']).toMatch(/json/);
      }
    });
  });

  describe('Parameter Validation', () => {
    it('devrait valider les paramètres manquants pour weather/current', async () => {
      const response = await request(app).get('/api/weather/current');
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('devrait valider les paramètres manquants pour air-quality/city', async () => {
      const response = await request(app).get('/api/air-quality/city');
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('devrait valider les paramètres manquants pour openaq/coords', async () => {
      const response = await request(app).get('/api/openaq/coords');
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('CORS and Headers', () => {
    it('devrait accepter les requêtes GET', async () => {
      const response = await request(app).get('/api/weather/test');
      expect(response.status).not.toBe(405); // Method Not Allowed
    });

    it('devrait accepter le content-type JSON', async () => {
      const response = await request(app)
        .get('/api/weather/test')
        .set('Content-Type', 'application/json');
      expect(response.status).not.toBe(415); // Unsupported Media Type
    });
  });
});
