# Services Environnement

> Retour à la [page principale du backend](./README.md).

## 📖 Vue d'ensemble

Les services environnement encapsulent les appels aux APIs externes pour récupérer des données météo et qualité de l'air. Chaque service gère l'authentification, les erreurs et la transformation des données.

## 🏗️ Architecture

```
Services/
└── environment/
    ├── index.ts                  # Export centralisé
    ├── openweather.service.ts    # Météo
    ├── waqi.service.ts           # Qualité de l'air (WAQI)
    └── openaq.service.ts         # Qualité de l'air (OpenAQ)
```

## 🌡️ OpenWeatherService

Service pour récupérer les données météo via OpenWeatherMap.

### Configuration

```typescript
import { OpenWeatherService } from './services/environment';

const weatherService = new OpenWeatherService(
  process.env.OPENWEATHER_API_KEY!
);
```

### Méthodes

#### `getCurrentWeather(city: string, country?: string)`

Récupère la météo actuelle pour une ville.

```typescript
const weather = await weatherService.getCurrentWeather('Paris', 'FR');

console.log(`
  Température: ${weather.main.temp}°C
  Ressenti: ${weather.main.feels_like}°C
  Humidité: ${weather.main.humidity}%
  Vent: ${weather.wind.speed} m/s
`);
```

#### `getCurrentWeatherByCoords(lat: number, lon: number)`

Récupère la météo par coordonnées GPS.

```typescript
const weather = await weatherService.getCurrentWeatherByCoords(
  43.58,  // Latitude Antibes
  7.12    // Longitude Antibes
);
```

#### `getForecast(city: string, country?: string)`

Récupère les prévisions sur 5 jours.

```typescript
const forecast = await weatherService.getForecast('Paris', 'FR');

forecast.list.forEach(item => {
  console.log(`${item.dt_txt}: ${item.main.temp}°C`);
});
```

#### `getForecastByCoords(lat: number, lon: number)`

Récupère les prévisions par coordonnées.

```typescript
const forecast = await weatherService.getForecastByCoords(48.8566, 2.3522);
```

#### `testConnection()`

Teste la connexion à l'API OpenWeather.

```typescript
const isConnected = await weatherService.testConnection();
console.log('OpenWeather:', isConnected ? 'OK' : 'KO');
```

### Types de Réponse

```typescript
interface CurrentWeatherResponse {
  coord: {
    lon: number;
    lat: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  wind: {
    speed: number;
    deg: number;
  };
  clouds: {
    all: number;
  };
  dt: number;
  name: string;
}

interface ForecastResponse {
  city: {
    id: number;
    name: string;
    coord: { lat: number; lon: number };
    country: string;
  };
  list: Array<{
    dt: number;
    main: CurrentWeatherResponse['main'];
    weather: CurrentWeatherResponse['weather'];
    wind: CurrentWeatherResponse['wind'];
    dt_txt: string;
  }>;
}
```

### Gestion des Erreurs

```typescript
try {
  const weather = await weatherService.getCurrentWeather('InvalidCity');
} catch (error) {
  // Erreur: "OpenWeather API error: city not found"
  console.error(error.message);
}
```

### Configuration API

- **Unités** : Métrique (Celsius, km/h)
- **Langue** : Français
- **Timeout** : 10 secondes
- **Base URL** : `https://api.openweathermap.org/data/2.5`

---

## 💨 WAQIService

Service pour récupérer l'indice de qualité de l'air via WAQI (World Air Quality Index).

### Configuration

```typescript
import { WAQIService } from './services/environment';

const waqiService = new WAQIService(
  process.env.WAQI_API_KEY!
);
```

### Méthodes

#### `getAirQuality(city: string)`

Récupère l'AQI pour une ville.

```typescript
const airQuality = await waqiService.getAirQuality('Paris');

console.log(`
  AQI: ${airQuality.data.aqi}
  Polluant dominant: ${airQuality.data.dominentpol}
  PM2.5: ${airQuality.data.iaqi.pm25?.v}
  Station: ${airQuality.data.city.name}
`);
```

#### `getAirQualityByCoords(lat: number, lon: number)`

Récupère l'AQI par coordonnées.

```typescript
const airQuality = await waqiService.getAirQualityByCoords(43.58, 7.12);
```

#### `searchStations(keyword: string)`

Recherche des stations de mesure.

```typescript
const results = await waqiService.searchStations('Paris');

results.data.forEach(station => {
  console.log(`${station.uid}: ${station.station.name}`);
});
```

#### `getStationById(stationId: number)`

Récupère les données d'une station spécifique.

```typescript
const station = await waqiService.getStationById(5724);
```

#### `getAQICategory(aqi: number)` (static)

Retourne la catégorie d'un indice AQI.

```typescript
const category = WAQIService.getAQICategory(75);

console.log(`
  Niveau: ${category.level}       // "Moderate"
  Couleur: ${category.color}      // "yellow"
  Description: ${category.description}
`);
```

**Catégories:**
- 0-50: Good (Bon) - `green`
- 51-100: Moderate (Modéré) - `yellow`
- 101-150: Unhealthy for Sensitive Groups - `orange`
- 151-200: Unhealthy - `red`
- 201-300: Very Unhealthy - `purple`
- 301+: Hazardous - `maroon`

#### `testConnection()`

Teste la connexion à l'API WAQI.

```typescript
const isConnected = await waqiService.testConnection();
```

### Types de Réponse

```typescript
interface AirQualityResponse {
  status: string;
  data: {
    aqi: number;
    idx: number;
    city: {
      geo: [number, number];
      name: string;
      url: string;
    };
    dominentpol: string;
    iaqi: {
      [key: string]: {
        v: number;
      };
    };
    time: {
      s: string;
      tz: string;
      v: number;
    };
  };
}

interface AQICategory {
  level: string;
  color: string;
  description: string;
}
```

### Gestion des Erreurs

```typescript
try {
  const aqi = await waqiService.getAirQuality('InvalidCity');
} catch (error) {
  // Erreur: "WAQI API error: Unknown station"
  console.error(error.message);
}
```

### Configuration API

- **Timeout** : 10 secondes
- **Base URL** : `https://api.waqi.info`
- **Token** : Requis dans chaque requête

---

## 🌿 OpenAQService

Service pour récupérer les données de qualité de l'air via OpenAQ (open source, gratuit).

### Configuration

```typescript
import { OpenAQService } from './services/environment';

// Pas de clé API nécessaire
const openaqService = new OpenAQService();
```

### Méthodes

#### `getAirQualityByCity(city: string, country?: string)`

Récupère les données de qualité de l'air pour une ville.

```typescript
const airQuality = await openaqService.getAirQualityByCity('Paris', 'FR');

console.log(`
  Station: ${airQuality.location}
  Ville: ${airQuality.city}
  Pays: ${airQuality.country}
`);

airQuality.measurements.forEach(m => {
  console.log(`${m.parameter}: ${m.value} ${m.unit}`);
});
```

#### `getAirQualityByCoords(lat: number, lon: number, radius?: number)`

Récupère les données par coordonnées (avec rayon de recherche).

```typescript
const airQuality = await openaqService.getAirQualityByCoords(
  43.58,
  7.12,
  10000  // Rayon de 10km
);
```

#### `searchLocations(query: string, limit?: number)`

Recherche des stations de mesure.

```typescript
const locations = await openaqService.searchLocations('Paris', 10);

locations.results.forEach(loc => {
  console.log(`${loc.name} (${loc.city}, ${loc.country})`);
});
```

#### `getCountries()`

Liste tous les pays disponibles.

```typescript
const countries = await openaqService.getCountries();

countries.results.forEach(country => {
  console.log(`${country.name} (${country.code}): ${country.count} stations`);
});
```

#### `getParameters()`

Liste tous les paramètres mesurés.

```typescript
const params = await openaqService.getParameters();

params.results.forEach(param => {
  console.log(`${param.name}: ${param.description}`);
});
```

#### `calculateAQI(pm25Value: number)` (static)

Calcule l'AQI à partir d'une valeur PM2.5.

```typescript
const result = OpenAQService.calculateAQI(35.5);

console.log(`
  AQI: ${result.aqi}              // 101
  Catégorie: ${result.category}   // "Unhealthy for Sensitive Groups"
  Couleur: ${result.color}         // "orange"
`);
```

#### `testConnection()`

Teste la connexion à l'API OpenAQ.

```typescript
const isConnected = await openaqService.testConnection();
```

### Types de Réponse

```typescript
interface AirQualityData {
  location: string;
  city: string;
  country: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  measurements: Array<{
    parameter: string;
    value: number;
    unit: string;
    lastUpdated: string;
  }>;
  timestamp: string;
  aqi?: number;
}

interface OpenAQLocation {
  id: number;
  name: string;
  city: string;
  country: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  parameters: Array<{
    id: number;
    name: string;
    units: string;
    lastValue: number;
  }>;
}
```

### Gestion des Erreurs

```typescript
try {
  const data = await openaqService.getAirQualityByCity('InvalidCity');
} catch (error) {
  // Erreur: "OpenAQ API error: No data found"
  console.error(error.message);
}
```

### Configuration API

- **API Version** : v3
- **Timeout** : 10 secondes
- **Base URL** : `https://api.openaq.org/v3`
- **Gratuit** : Pas de clé API requise
- **Limite** : Pas de rate limit strict

---

## 🔄 Utilisation dans les Routes

### Exemple complet

```typescript
import express from 'express';
import { OpenWeatherService, WAQIService } from '../services/environment';

const router = express.Router();

// Initialiser les services
const weatherService = new OpenWeatherService(
  process.env.OPENWEATHER_API_KEY!
);
const waqiService = new WAQIService(
  process.env.WAQI_API_KEY!
);

// Route combinée
router.get('/environment/:city', async (req, res) => {
  try {
    const { city } = req.params;
    
    // Récupérer météo et qualité de l'air en parallèle
    const [weather, airQuality] = await Promise.all([
      weatherService.getCurrentWeather(city),
      waqiService.getAirQuality(city)
    ]);
    
    res.json({
      city,
      weather: {
        temp: weather.main.temp,
        humidity: weather.main.humidity,
        description: weather.weather[0].description
      },
      airQuality: {
        aqi: airQuality.data.aqi,
        category: WAQIService.getAQICategory(airQuality.data.aqi)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

---

## 🧪 Tests

Tous les services sont testés unitairement :

```bash
# Tests des services
npm test services

# Tests spécifiques
npm test openweather.service
npm test waqi.service
npm test openaq.service
```

Voir [testing-guide.md](./testing-guide.md) pour plus de détails.

---

## 📊 Comparaison des Services

| Feature | OpenWeather | WAQI | OpenAQ |
|---------|-------------|------|--------|
| **Données** | Météo | Qualité air | Qualité air |
| **Gratuit** | 5J req/jour | Illimité | Illimité |
| **Clé API** | Requise | Requise | Non requise |
| **Couverture** | Mondiale | Mondiale | Mondiale |
| **Données temps réel** | ✅ | ✅ | ✅ |
| **Prévisions** | ✅ 5 jours | ❌ | ❌ |
| **Open source** | ❌ | ❌ | ✅ |
| **AQI** | ❌ | ✅ | ✅ (calculé) |

---

## 📚 Ressources

- [OpenWeatherMap Docs](https://openweathermap.org/api)
- [WAQI API Docs](https://aqicn.org/api/)
- [OpenAQ API v3 Docs](https://docs.openaq.org/)
- [EPA AQI Guide](https://www.airnow.gov/aqi/aqi-basics/)
