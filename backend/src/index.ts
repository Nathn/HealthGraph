import express, { Application, Request, Response } from 'express';
import * as dotenv from 'dotenv';
import apiRoutes from './api/routes';
import { initializeVault } from './config/vault';
import connectToDatabase from './config/database';

// Charger les variables d'environnement
dotenv.config();

const app: Application = express();
const PORT = process.env.BACKEND_PORT || 8000;
const HOST = process.env.BACKEND_HOST || 'localhost';

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS pour le développement
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  next();
});

// Routes de santé
app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'HealthGraph AI API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      weather: '/api/weather/*',
      airQuality: '/api/air-quality/*',
      openaq: '/api/openaq/*'
    }
  });
});

app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Monter les routes API
app.use('/api', apiRoutes);

// Gestionnaire 404
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.path}`,
    availableEndpoints: [
      'GET /',
      'GET /health',
      'GET /api/weather/*',
      'GET /api/air-quality/*',
      'GET /api/openaq/*'
    ]
  });
});

// Gestionnaire d'erreurs
app.use((err: Error, req: Request, res: Response, next: Function) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Initialisation et démarrage du serveur
async function startServer() {
  console.log(`
╔═══════════════════════════════════════════════════╗
║          HealthGraph AI Backend Server            ║
╚═══════════════════════════════════════════════════╝
`);

  // Initialiser Vault et charger les secrets
  await initializeVault();

  // Connecter à la base de données
  await connectToDatabase();

  // Démarrer le serveur
  app.listen(PORT, () => {
    console.log(`
Server running on: http://${HOST}:${PORT}
Environment: ${process.env.NODE_ENV || 'development'}
Vault: Connected
MongoDB: Connected
OpenWeather API: ${process.env.OPENWEATHER_API_KEY ? 'Configured' : 'Not configured'}
WAQI API: ${process.env.WAQI_API_KEY ? 'Configured' : 'Not configured'}
OpenAQ API: ${process.env.OPENAQ_API_KEY ? 'Configured' : 'Not configured'}

Available endpoints:
   GET  /                           - API info
   GET  /health                     - Health check
   GET  /api/weather/*              - Weather data (OpenWeather)
   GET  /api/air-quality/*          - Air quality data (WAQI)
   GET  /api/openaq/*               - Air quality data (OpenAQ - Open Source)

Quick tests:
   npm run test:env                 - Test all APIs
   npm run test:quick               - Quick connectivity test

Ready to accept requests!
    `);
  });
}

// Démarrer le serveur
startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

export default app;
