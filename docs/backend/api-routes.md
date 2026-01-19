# Documentation des Routes API

> Retour à la [page principale du backend](./README.md).

## 📡 Vue d'ensemble

Le backend expose 3 catégories de routes pour récupérer des données environnementales :

- **Weather** (`/api/weather/*`) - Données météo via OpenWeatherMap
- **Air Quality** (`/api/air-quality/*`) - Qualité de l'air via WAQI
- **OpenAQ** (`/api/openaq/*`) - Qualité de l'air via OpenAQ (open source)

## 🌐 URL de Base

```
http://localhost:8000/api
```

## 📋 Routes Disponibles

### 🌡️ Routes Météo (OpenWeather)

#### `GET /api/weather/current`

Récupère la météo actuelle pour une ville.

**Query Parameters:**
- `city` (string, required) - Nom de la ville

**Exemple:**
```bash
curl "http://localhost:8000/api/weather/current?city=Paris"
```

**Réponse (200 OK):**
```json
{
  "coord": { "lon": 2.3488, "lat": 48.8534 },
  "weather": [
    {
      "id": 800,
      "main": "Clear",
      "description": "clear sky",
      "icon": "01d"
    }
  ],
  "main": {
    "temp": 20.5,
    "feels_like": 19.8,
    "temp_min": 18.0,
    "temp_max": 22.0,
    "pressure": 1013,
    "humidity": 60
  },
  "wind": { "speed": 3.5, "deg": 180 },
  "dt": 1697107200,
  "name": "Paris"
}
```

---

#### `GET /api/weather/current/coords`

Récupère la météo actuelle par coordonnées GPS.

**Query Parameters:**
- `lat` (number, required) - Latitude
- `lon` (number, required) - Longitude

**Exemple:**
```bash
curl "http://localhost:8000/api/weather/current/coords?lat=48.8566&lon=2.3522"
```

---

#### `GET /api/weather/forecast`

Récupère les prévisions météo sur 5 jours.

**Query Parameters:**
- `city` (string, required) - Nom de la ville

**Exemple:**
```bash
curl "http://localhost:8000/api/weather/forecast?city=Paris"
```

**Réponse (200 OK):**
```json
{
  "city": {
    "id": 2988507,
    "name": "Paris",
    "coord": { "lat": 48.8534, "lon": 2.3488 },
    "country": "FR"
  },
  "list": [
    {
      "dt": 1697122800,
      "main": {
        "temp": 18.5,
        "feels_like": 17.9,
        "temp_min": 18.5,
        "temp_max": 19.2,
        "pressure": 1015,
        "humidity": 65
      },
      "weather": [
        {
          "id": 803,
          "main": "Clouds",
          "description": "broken clouds",
          "icon": "04d"
        }
      ],
      "dt_txt": "2024-10-12 15:00:00"
    }
  ]
}
```

---

#### `GET /api/weather/forecast/coords`

Récupère les prévisions par coordonnées GPS.

**Query Parameters:**
- `lat` (number, required) - Latitude
- `lon` (number, required) - Longitude

**Exemple:**
```bash
curl "http://localhost:8000/api/weather/forecast/coords?lat=43.58&lon=7.12"
```

---

#### `GET /api/weather/test`

Teste la connexion à l'API OpenWeather.

**Réponse (200 OK):**
```json
{
  "status": "ok",
  "service": "OpenWeather",
  "timestamp": "2024-10-12T10:30:00.000Z"
}
```

---

### 💨 Routes Qualité de l'Air (WAQI)

#### `GET /api/air-quality/city`

Récupère l'indice de qualité de l'air (AQI) pour une ville.

**Query Parameters:**
- `city` (string, required) - Nom de la ville

**Exemple:**
```bash
curl "http://localhost:8000/api/air-quality/city?city=Paris"
```

**Réponse (200 OK):**
```json
{
  "status": "ok",
  "data": {
    "aqi": 45,
    "idx": 5724,
    "city": {
      "name": "Paris",
      "geo": [48.8566, 2.3522],
      "url": "https://aqicn.org/city/paris"
    },
    "dominentpol": "pm25",
    "iaqi": {
      "pm25": { "v": 12.5 },
      "pm10": { "v": 20.1 },
      "no2": { "v": 15.3 }
    },
    "time": {
      "s": "2024-10-12 10:00:00",
      "tz": "+02:00",
      "v": 1697108400
    }
  }
}
```

**Catégories AQI:**
- 0-50: Good (Bon) - Vert
- 51-100: Moderate (Modéré) - Jaune
- 101-150: Unhealthy for Sensitive Groups - Orange
- 151-200: Unhealthy (Mauvais) - Rouge
- 201-300: Very Unhealthy - Violet
- 301+: Hazardous (Dangereux) - Marron

---

#### `GET /api/air-quality/coords`

Récupère l'AQI par coordonnées GPS.

**Query Parameters:**
- `lat` (number, required) - Latitude
- `lon` (number, required) - Longitude

**Exemple:**
```bash
curl "http://localhost:8000/api/air-quality/coords?lat=43.58&lon=7.12"
```

---

#### `GET /api/air-quality/search`

Recherche des stations de mesure par mot-clé.

**Query Parameters:**
- `keyword` (string, required) - Mot-clé de recherche

**Exemple:**
```bash
curl "http://localhost:8000/api/air-quality/search?keyword=Paris"
```

**Réponse (200 OK):**
```json
{
  "status": "ok",
  "data": [
    {
      "uid": 5724,
      "station": {
        "name": "Paris Centre",
        "time": "2024-10-12T10:00:00+02:00"
      }
    },
    {
      "uid": 5725,
      "station": {
        "name": "Paris 13ème",
        "time": "2024-10-12T10:00:00+02:00"
      }
    }
  ]
}
```

---

#### `GET /api/air-quality/station/:id`

Récupère les données d'une station spécifique.

**Path Parameters:**
- `id` (number, required) - ID de la station

**Exemple:**
```bash
curl "http://localhost:8000/api/air-quality/station/5724"
```

---

#### `GET /api/air-quality/test`

Teste la connexion à l'API WAQI.

**Réponse (200 OK):**
```json
{
  "status": "ok",
  "service": "WAQI",
  "timestamp": "2024-10-12T10:30:00.000Z"
}
```

---

### 🌿 Routes OpenAQ (Open Source)

#### `GET /api/openaq/city/:city`

Récupère les données de qualité de l'air pour une ville (OpenAQ).

**Path Parameters:**
- `city` (string, required) - Nom de la ville

**Query Parameters:**
- `country` (string, optional) - Code pays (ISO 3166-1 alpha-2)

**Exemple:**
```bash
curl "http://localhost:8000/api/openaq/city/Paris?country=FR"
```

**Réponse (200 OK):**
```json
{
  "location": "Paris Centre",
  "city": "Paris",
  "country": "France",
  "coordinates": {
    "latitude": 48.8566,
    "longitude": 2.3522
  },
  "measurements": [
    {
      "parameter": "pm25",
      "value": 12.5,
      "unit": "µg/m³",
      "lastUpdated": "2024-10-12T10:00:00Z"
    },
    {
      "parameter": "pm10",
      "value": 20.1,
      "unit": "µg/m³",
      "lastUpdated": "2024-10-12T10:00:00Z"
    }
  ],
  "timestamp": "2024-10-12T10:30:00.000Z",
  "aqi": 52
}
```

---

#### `GET /api/openaq/coords`

Récupère les données par coordonnées GPS.

**Query Parameters:**
- `lat` (number, required) - Latitude (-90 à 90)
- `lon` (number, required) - Longitude (-180 à 180)
- `radius` (number, optional) - Rayon de recherche en mètres (défaut: 25000)

**Exemple:**
```bash
curl "http://localhost:8000/api/openaq/coords?lat=43.58&lon=7.12&radius=10000"
```

---

#### `GET /api/openaq/search`

Recherche de stations par nom.

**Query Parameters:**
- `q` (string, required) - Requête de recherche
- `limit` (number, optional) - Nombre de résultats (défaut: 10, max: 100)

**Exemple:**
```bash
curl "http://localhost:8000/api/openaq/search?q=Paris&limit=5"
```

**Réponse (200 OK):**
```json
{
  "results": [
    {
      "id": 12345,
      "name": "Paris Centre",
      "city": "Paris",
      "country": "FR",
      "coordinates": {
        "latitude": 48.8566,
        "longitude": 2.3522
      }
    }
  ]
}
```

---

#### `GET /api/openaq/location/:id`

Récupère les détails d'une station spécifique.

**Path Parameters:**
- `id` (number, required) - ID de la station

**Exemple:**
```bash
curl "http://localhost:8000/api/openaq/location/12345"
```

---

#### `GET /api/openaq/countries`

Liste tous les pays disponibles dans OpenAQ.

**Exemple:**
```bash
curl "http://localhost:8000/api/openaq/countries"
```

**Réponse (200 OK):**
```json
{
  "results": [
    {
      "code": "FR",
      "name": "France",
      "count": 1234
    },
    {
      "code": "US",
      "name": "United States",
      "count": 5678
    }
  ]
}
```

---

#### `GET /api/openaq/parameters`

Liste tous les paramètres mesurés (PM2.5, PM10, NO2, etc.).

**Exemple:**
```bash
curl "http://localhost:8000/api/openaq/parameters"
```

**Réponse (200 OK):**
```json
{
  "results": [
    {
      "id": 2,
      "name": "pm25",
      "displayName": "PM2.5",
      "description": "Particulate matter less than 2.5 micrometers"
    },
    {
      "id": 1,
      "name": "pm10",
      "displayName": "PM10",
      "description": "Particulate matter less than 10 micrometers"
    }
  ]
}
```

---

#### `GET /api/openaq/test`

Teste la connexion à l'API OpenAQ.

**Réponse (200 OK):**
```json
{
  "status": "ok",
  "service": "OpenAQ",
  "timestamp": "2024-10-12T10:30:00.000Z"
}
```

---

## 🔧 Routes Utilitaires

#### `GET /`

Informations sur l'API.

**Réponse (200 OK):**
```json
{
  "name": "HealthGraph AI API",
  "version": "1.0.0",
  "status": "running",
  "endpoints": {
    "health": "/health",
    "weather": "/api/weather/*",
    "airQuality": "/api/air-quality/*",
    "openaq": "/api/openaq/*"
  }
}
```

---

#### `GET /health`

Health check du serveur.

**Réponse (200 OK):**
```json
{
  "status": "healthy",
  "timestamp": "2024-10-12T10:30:00.000Z",
  "uptime": 3600.5,
  "environment": "development"
}
```

---

## ⚠️ Gestion des Erreurs

### Codes de Statut HTTP

- `200 OK` - Succès
- `400 Bad Request` - Paramètres manquants ou invalides
- `404 Not Found` - Route ou ressource introuvable
- `500 Internal Server Error` - Erreur serveur
- `503 Service Unavailable` - API externe indisponible

### Format des Erreurs

```json
{
  "error": "Bad Request",
  "message": "Missing required parameter: city",
  "timestamp": "2024-10-12T10:30:00.000Z"
}
```

### Exemples d'Erreurs

**400 - Paramètre manquant:**
```bash
curl "http://localhost:8000/api/weather/current"
```
```json
{
  "error": "Bad Request",
  "message": "Missing required parameter: city"
}
```

**404 - Route inexistante:**
```bash
curl "http://localhost:8000/api/invalid"
```
```json
{
  "error": "Not Found",
  "message": "Cannot GET /api/invalid",
  "availableEndpoints": [
    "GET /",
    "GET /health",
    "GET /api/weather/*",
    "GET /api/air-quality/*",
    "GET /api/openaq/*"
  ]
}
```

---

## 🧪 Tests Rapides

### Script de test complet

```bash
#!/bin/bash
BASE_URL="http://localhost:8000"

echo "Testing Weather API..."
curl "$BASE_URL/api/weather/current?city=Paris"

echo -e "\n\nTesting Air Quality (WAQI)..."
curl "$BASE_URL/api/air-quality/city?city=Paris"

echo -e "\n\nTesting OpenAQ..."
curl "$BASE_URL/api/openaq/city/Paris?country=FR"

echo -e "\n\nTesting Health..."
curl "$BASE_URL/health"
```

### Tests avec HTTPie

```bash
# Weather
http GET localhost:8000/api/weather/current city==Paris

# Air Quality
http GET localhost:8000/api/air-quality/coords lat==43.58 lon==7.12

# OpenAQ
http GET localhost:8000/api/openaq/search q==Antibes limit==5
```

---

## 📚 Ressources Externes

- [OpenWeatherMap API](https://openweathermap.org/api)
- [WAQI API Documentation](https://aqicn.org/api/)
- [OpenAQ API v3](https://docs.openaq.org/)
