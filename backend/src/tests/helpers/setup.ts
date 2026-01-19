/**
 * Configuration globale pour les tests Jest
 */

// Mock des variables d'environnement pour les tests
process.env.WAQI_API_KEY = 'test_waqi_key';
process.env.OPENWEATHER_API_KEY = 'test_openweather_key';
process.env.NODE_ENV = 'test';

// Désactiver les logs pendant les tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};
