import request from 'supertest';
import express from 'express';
import weatherRoutes from '../../api/routes/weather.routes';
import airQualityRoutes from '../../api/routes/air-quality.routes';
import openaqRoutes from '../../api/routes/openaq.routes';

describe('API Routes - Tests simples', () => {
  let app: express.Express;

  beforeAll(() => {
    process.env.WAQI_API_KEY = 'test_key';
    process.env.OPENWEATHER_API_KEY = 'test_key';
    
    app = express();
    app.use(express.json());
    app.use('/api/weather', weatherRoutes);
    app.use('/api/air-quality', airQualityRoutes);
    app.use('/api/openaq', openaqRoutes);
  });

  describe('Validation des paramètres', () => {
    it('GET /api/weather/current - devrait retourner 400 sans city', async () => {
      const res = await request(app).get('/api/weather/current');
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('GET /api/air-quality/city - devrait retourner 400 sans city', async () => {
      const res = await request(app).get('/api/air-quality/city');
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('GET /api/openaq/coords - devrait retourner 400 sans lat/lon', async () => {
      const res = await request(app).get('/api/openaq/coords');
      expect(res.status).toBe(400);
    });

    it('GET /api/openaq/search - devrait retourner 400 sans q', async () => {
      const res = await request(app).get('/api/openaq/search');
      expect(res.status).toBe(400);
    });
  });

  describe('Routes inexistantes', () => {
    it('devrait retourner 404 pour route inexistante', async () => {
      const res = await request(app).get('/api/inexistant');
      expect(res.status).toBe(404);
    });
  });

  describe('Format des réponses', () => {
    it('les erreurs devraient être en JSON', async () => {
      const res = await request(app).get('/api/weather/current');
      expect(res.headers['content-type']).toMatch(/json/);
    });
  });
});
