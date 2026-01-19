# Guide des Tests

> Retour à la [page principale du backend](./README.md).

## 📖 Vue d'ensemble

Le projet utilise **Jest** pour les tests unitaires et d'intégration, avec une couverture actuelle de **65%**.

## 🏗️ Structure des Tests

```
tests/
├── routes/              # Tests des routes API (50 tests)
│   ├── air-quality.routes.test.ts
│   ├── openaq.routes.test.ts
│   ├── weather.routes.test.ts
│   └── routes.simple.test.ts
├── services/            # Tests des services (33 tests)
│   ├── openaq.service.test.ts
│   ├── openweather.service.test.ts
│   └── waqi.service.test.ts
├── helpers/             # Utilitaires de test (24 tests)
│   ├── setup.ts
│   ├── test-helpers.ts
│   └── test-helpers.test.ts
└── integration/         # Tests d'intégration (11 tests)
    └── api.integration.test.ts
```

## 🚀 Commandes

### Exécution des Tests

```bash
# Tous les tests
npm test

# Avec couverture
npm test -- --coverage

# Mode watch (re-exécute automatiquement)
npm test -- --watch

# Tests spécifiques
npm test routes           # Tous les tests de routes
npm test services         # Tous les tests de services
npm test openweather      # Tests du service OpenWeather

# Un fichier spécifique
npm test weather.routes.test.ts
```

### Génération du Rapport de Couverture

```bash
npm test -- --coverage --coverageDirectory=coverage
```

Le rapport HTML est généré dans `coverage/lcov-report/index.html`.

## 📊 État Actuel de la Couverture

### Vue Globale

```
Test Suites: 9 passed, 9 total
Tests:       124 passed, 124 total
Coverage:    65.17% statements
             44.06% branches
             79.36% functions
             65.03% lines
```

### Par Module

| Module | Statements | Branches | Functions | Lines |
|--------|-----------|----------|-----------|-------|
| **Routes** | 89.17% | 73.33% | 100% | 89.06% |
| air-quality.routes | 98.3% | 76.92% | 100% | 98.3% |
| openaq.routes | 100% | 80.55% | 100% | 100% |
| weather.routes | 80.35% | 60.71% | 100% | 80.35% |
| **Services** | 71.57% | 51.03% | 85.18% | 70.37% |
| openaq.service | 66% | 56% | 72.72% | 66% |
| openweather.service | 75.67% | 45.83% | 100% | 75.67% |
| waqi.service | 75.92% | 45.65% | 100% | 73.46% |
| **Helpers** | 100% | 100% | 100% | 100% |

## 🧪 Types de Tests

### 1. Tests Unitaires (Services)

Testent les services isolément avec des mocks d'axios.

**Exemple: `openweather.service.test.ts`**

```typescript
describe('OpenWeatherService', () => {
  let service: OpenWeatherService;
  
  beforeEach(() => {
    jest.clearAllMocks();
    service = new OpenWeatherService('test_api_key');
  });

  it('devrait retourner la météo actuelle', async () => {
    // Mock de la réponse axios
    mockAxiosInstance.get.mockResolvedValue({
      data: {
        main: { temp: 20, humidity: 60 },
        weather: [{ description: 'clear sky' }]
      }
    });
    
    const result = await service.getCurrentWeather('Paris');
    
    expect(result.main.temp).toBe(20);
    expect(mockAxiosInstance.get).toHaveBeenCalledWith(
      '/weather',
      expect.objectContaining({
        params: { q: 'Paris' }
      })
    );
  });
});
```

### 2. Tests d'Intégration (Routes)

Testent les routes Express avec supertest.

**Exemple: `weather.routes.test.ts`**

```typescript
describe('Weather Routes', () => {
  describe('GET /api/weather/current', () => {
    it('devrait retourner la météo actuelle', async () => {
      const response = await request(app)
        .get('/api/weather/current')
        .query({ city: 'Paris' });
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('main');
      expect(response.body).toHaveProperty('weather');
    });
    
    it('devrait valider le paramètre city', async () => {
      const response = await request(app)
        .get('/api/weather/current');
      
      expect(response.status).toBe(400);
      expect(response.body.error).toContain('city');
    });
  });
});
```

### 3. Tests d'Intégration Complets

Testent le montage des routes et l'intégration globale.

**Exemple: `api.integration.test.ts`**

```typescript
describe('API Integration Tests', () => {
  it('devrait monter les routes weather correctement', async () => {
    const response = await request(app)
      .get('/api/weather/current')
      .query({ city: 'Paris' });
    
    expect(response.status).not.toBe(404);
  });
  
  it('devrait retourner 404 pour une route inexistante', async () => {
    const response = await request(app)
      .get('/api/invalid-route');
    
    expect(response.status).toBe(404);
  });
});
```

### 4. Tests Utilitaires

Testent les helpers et fonctions utilitaires.

**Exemple: `test-helpers.test.ts`**

```typescript
describe('Test Helpers', () => {
  describe('mockAirQualityData', () => {
    it('devrait avoir la structure WAQI correcte', () => {
      const data = mockAirQualityData('waqi');
      
      expect(data).toHaveProperty('status', 'ok');
      expect(data.data).toHaveProperty('aqi');
      expect(data.data.aqi).toBeGreaterThan(0);
    });
  });
});
```

## 🔧 Configuration Jest

**`jest.config.js`**

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.test.ts',
    '!src/**/*.spec.ts',
    '!src/tests/**',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  setupFilesAfterEnv: ['<rootDir>/src/tests/helpers/setup.ts'],
  testTimeout: 10000,
};
```

## 🛠️ Stratégie de Mocking

### Mock d'Axios

Les services utilisent `axios.create()`, donc on mock différemment :

```typescript
// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock axios.create pour retourner un client mocké
const mockAxiosInstance = {
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
};

mockedAxios.create = jest.fn(() => mockAxiosInstance as any);
mockedAxios.isAxiosError = jest.fn((error: any) => 
  error && error.isAxiosError === true
);

// Dans les tests
mockAxiosInstance.get.mockResolvedValue({ data: {...} });
```

### Mock des Services dans les Routes

```typescript
jest.mock('../../services/environment', () => ({
  OpenWeatherService: jest.fn().mockImplementation(() => ({
    getCurrentWeather: jest.fn().mockResolvedValue({
      main: { temp: 20, humidity: 60 },
      weather: [{ description: 'clear sky' }]
    }),
    testConnection: jest.fn().mockResolvedValue(true),
  })),
}));
```

### Setup Global

**`src/tests/helpers/setup.ts`**

```typescript
// Mock console pour éviter le bruit dans les tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Variables d'environnement pour les tests
process.env.NODE_ENV = 'test';
process.env.WAQI_API_KEY = 'test_waqi_key';
process.env.OPENWEATHER_API_KEY = 'test_openweather_key';
process.env.OPENAQ_API_KEY = 'test_openaq_key';
```

## ✅ Bonnes Pratiques

### 1. Organisation des Tests

```typescript
describe('NomDuModule', () => {
  describe('NomDeLaFonction', () => {
    it('devrait faire quelque chose de spécifique', () => {
      // Arrange
      const input = 'test';
      
      // Act
      const result = maFonction(input);
      
      // Assert
      expect(result).toBe('expected');
    });
  });
});
```

### 2. Nettoyage entre les Tests

```typescript
beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});
```

### 3. Tests Async/Await

```typescript
it('devrait gérer les promesses', async () => {
  const result = await asyncFunction();
  expect(result).toBeDefined();
});

it('devrait gérer les erreurs', async () => {
  await expect(failingFunction())
    .rejects
    .toThrow('Expected error message');
});
```

### 4. Assertions Précises

```typescript
// ✅ BON
expect(response.body).toHaveProperty('data.aqi');
expect(mockFn).toHaveBeenCalledWith(
  expect.stringContaining('/weather'),
  expect.objectContaining({ params: { city: 'Paris' } })
);

// ❌ MAUVAIS
expect(response.body).toBeDefined();
expect(mockFn).toHaveBeenCalled();
```

### 5. Descriptions Claires

```typescript
// ✅ BON
it('devrait retourner 400 si le paramètre city est manquant', () => {});

// ❌ MAUVAIS
it('test city', () => {});
```

## 📈 Améliorer la Couverture

### Zones à Améliorer

1. **Gestion d'erreurs dans les services** (branches 45-56%)
   - Tester tous les cas d'erreur HTTP (401, 404, 500)
   - Tester les timeouts et erreurs réseau

2. **Routes weather** (80% vs 100% pour openaq)
   - Ajouter tests pour paramètres optionnels
   - Tester edge cases (coordonnées invalides, etc.)

3. **Configuration Vault** (0% - non testé)
   - Ajouter tests pour le client Vault
   - Tester la gestion des secrets manquants

### Exemple: Ajouter un Test

```typescript
// Dans weather.routes.test.ts
it('devrait gérer les erreurs 404 de l\'API', async () => {
  // Mock une erreur 404
  mockService.getCurrentWeather.mockRejectedValue(
    new Error('City not found')
  );
  
  const response = await request(app)
    .get('/api/weather/current')
    .query({ city: 'InvalidCity' });
  
  expect(response.status).toBe(500);
  expect(response.body.error).toBeDefined();
});
```

## 🐛 Débogage des Tests

### Exécuter un seul test

```bash
# Avec le nom du test
npm test -- -t "devrait retourner la météo actuelle"

# Avec only
it.only('devrait retourner la météo actuelle', async () => {
  // Ce test sera le seul exécuté
});
```

### Verbose Mode

```bash
npm test -- --verbose
```

### Afficher les Logs

Temporairement dé-mocker console dans un test :

```typescript
it('devrait logger quelque chose', () => {
  const originalLog = console.log;
  console.log = originalLog; // Restaurer temporairement
  
  maFonction();
  
  console.log = jest.fn(); // Re-mocker
});
```

### Watch Mode avec Filtres

```bash
# Watch uniquement les fichiers modifiés
npm test -- --watch --onlyChanged

# Watch avec pattern
npm test -- --watch --testPathPattern=weather
```

## 📚 Ressources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Supertest](https://github.com/visionmedia/supertest)
- [Testing Best Practices](https://testingjavascript.com/)

## ✅ Checklist pour Nouveaux Tests

- [ ] Test du cas nominal (happy path)
- [ ] Tests des validations (paramètres manquants/invalides)
- [ ] Tests des erreurs (404, 500, timeout)
- [ ] Tests des edge cases (valeurs limites)
- [ ] Mocks correctement configurés
- [ ] Nettoyage entre les tests (beforeEach/afterEach)
- [ ] Descriptions claires et précises
- [ ] Assertions spécifiques (pas juste toBeDefined)
- [ ] Pas de dépendances externes (APIs réelles)
- [ ] Pas de tests flaky (timing-dependent)
