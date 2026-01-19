# Agent de Monitoring Environnemental

## Vue d'ensemble

L'agent de monitoring environnemental surveille en temps réel les conditions environnementales (qualité de l'air, pollen, température) et génère des alertes intelligentes basées sur l'analyse par IA.

## Architecture

L'agent suit la même architecture que l'agent `predictor`:
- Service situé dans `backend/src/agents/environmental-monitor.ts`
- Endpoint API dans `backend/src/api/routes/agents.ts`
- Tests unitaires et d'intégration

## Fonctionnalités

### 1. Collecte de données environnementales
- **OpenWeather**: Température, humidité, conditions météo
- **WAQI (World Air Quality Index)**: AQI, polluants (PM2.5, PM10, O3, NO2)
- **Estimation de pollen**: Basée sur température et humidité (à remplacer par une vraie API)

### 2. Détection d'alertes
Alertes automatiques basées sur des seuils configurables:
- **AQI**: Alerte si > 150 (Unhealthy)
- **Pollen**: Alerte si > 8/10
- **Température basse**: Alerte si < 5°C
- **Température haute**: Alerte si > 35°C
- **Alerte combinée**: AQI élevé + température extrême

### 3. Analyse par IA (Vertex AI / Gemini)
L'IA analyse les conditions et génère:
- **Patterns dangereux**: Détection de combinaisons à risque
- **Alertes contextuelles**: Messages adaptés aux conditions
- **Actions préventives**: Recommandations concrètes
- **Raisonnement**: Explication en français

### 4. Évaluation de l'impact santé
- **Niveau de risque**: low, medium, high, critical
- **Groupes affectés**: Personnes vulnérables (asthmatiques, âgées, allergiques, etc.)
- **Symptômes potentiels**: Liés aux conditions actuelles

## API Endpoint

### GET `/api/agents/monitor/:location`

Surveille l'environnement pour une localisation donnée.

#### Paramètres

**Path Parameters:**
- `location` (requis): Nom de la ville (ex: "Nice", "Paris")

**Query Parameters:**
- `latitude` (optionnel): Latitude GPS
- `longitude` (optionnel): Longitude GPS

**Body (optionnel):**
```json
{
  "userThresholds": {
    "aqiMax": 150,
    "pollenMax": 8,
    "temperatureMin": 5,
    "temperatureMax": 35
  }
}
```

#### Exemple de requête

```bash
# Par nom de ville
curl http://localhost:3000/api/agents/monitor/Nice

# Par coordonnées GPS
curl "http://localhost:3000/api/agents/monitor/Nice?latitude=43.7102&longitude=7.2620"

# Avec seuils personnalisés
curl -X GET http://localhost:3000/api/agents/monitor/Nice \
  -H "Content-Type: application/json" \
  -d '{
    "userThresholds": {
      "aqiMax": 100,
      "pollenMax": 6
    }
  }'
```

#### Exemple de réponse

```json
{
  "timestamp": "2025-11-01T10:30:00.000Z",
  "location": "Nice",
  "coordinates": {
    "latitude": 43.7102,
    "longitude": 7.2620
  },
  "currentConditions": {
    "aqi": 165,
    "aqiLevel": "Unhealthy",
    "pollen": 8,
    "temperature": 28,
    "humidity": 55,
    "pollutants": {
      "pm25": 45,
      "pm10": 65,
      "o3": 30,
      "no2": 20
    }
  },
  "alerts": [
    {
      "severity": "high",
      "type": "air_quality",
      "message": "Air quality index (165) exceeds safe threshold",
      "currentValue": 165,
      "threshold": 150,
      "unit": "AQI"
    },
    {
      "severity": "medium",
      "type": "pollen",
      "message": "Pollen level (8/10) is very high",
      "currentValue": 8,
      "threshold": 8,
      "unit": "level"
    }
  ],
  "aiAnalysis": {
    "dangerousPatterns": [
      "AQI élevé (165) combiné à un niveau de pollen important (8/10)",
      "Concentration élevée de PM2.5 et PM10"
    ],
    "contextualAlerts": [
      "Conditions défavorables pour les personnes asthmatiques et allergiques",
      "Risque accru de problèmes respiratoires"
    ],
    "preventiveActions": [
      "Limiter les activités extérieures intenses",
      "Porter un masque respiratoire si sortie nécessaire",
      "Prendre vos antihistaminiques et médicaments préventifs",
      "Garder les fenêtres fermées",
      "Utiliser un purificateur d'air intérieur"
    ],
    "reasoning": "La combinaison d'une qualité de l'air médiocre et d'un niveau de pollen élevé crée des conditions particulièrement difficiles pour les personnes souffrant d'asthme ou d'allergies. Les particules PM2.5 et PM10 peuvent aggraver les symptômes allergiques."
  },
  "healthImpact": {
    "riskLevel": "high",
    "affectedGroups": [
      "Personnes asthmatiques",
      "Personnes âgées",
      "Enfants",
      "Personnes allergiques"
    ],
    "symptoms": [
      "Difficultés respiratoires",
      "Irritation des yeux et de la gorge",
      "Éternuements",
      "Congestion nasale",
      "Démangeaisons"
    ]
  }
}
```

## Seuils par défaut

```typescript
const DEFAULT_THRESHOLDS = {
  aqiMax: 150,        // AQI > 150 = Unhealthy
  pollenMax: 8,       // Niveau de pollen élevé
  temperatureMin: 5,  // < 5°C peut être problématique
  temperatureMax: 35  // > 35°C peut être dangereux
};
```

Ces seuils peuvent être personnalisés par requête via le paramètre `userThresholds`.

## Niveaux de sévérité

Les alertes sont classées en 4 niveaux de sévérité:

1. **low**: Conditions normales
2. **medium**: Attention requise pour certains groupes
3. **high**: Conditions défavorables, actions préventives recommandées
4. **critical**: Conditions dangereuses, rester à l'intérieur

## Niveaux AQI

| AQI | Niveau | Description |
|-----|--------|-------------|
| 0-50 | Good | Qualité de l'air satisfaisante |
| 51-100 | Moderate | Qualité de l'air acceptable |
| 101-150 | Unhealthy for Sensitive Groups | Groupes sensibles affectés |
| 151-200 | Unhealthy | Tout le monde peut être affecté |
| 201-300 | Very Unhealthy | Alerte santé |
| 301+ | Hazardous | Conditions d'urgence |

## Tests

### Tests unitaires
```bash
npm test -- environmental-monitor.test.ts
```

### Tests d'intégration
```bash
npm test -- agents.routes.test.ts
```

### Coverage
Les tests couvrent:
- ✅ Initialisation avec/sans API keys
- ✅ Monitoring par nom de ville
- ✅ Monitoring par coordonnées GPS
- ✅ Détection d'alertes (AQI, pollen, température)
- ✅ Seuils personnalisés
- ✅ Gestion d'erreurs API
- ✅ Évaluation de l'impact santé
- ✅ Routes API (succès et erreurs)

## Cas d'usage

### 1. Monitoring pour personne asthmatique
```bash
curl "http://localhost:3000/api/agents/monitor/Nice" \
  -H "Content-Type: application/json" \
  -d '{
    "userThresholds": {
      "aqiMax": 100,
      "pollenMax": 6
    }
  }'
```

### 2. Alerte canicule
```bash
curl "http://localhost:3000/api/agents/monitor/Nice" \
  -H "Content-Type: application/json" \
  -d '{
    "userThresholds": {
      "temperatureMax": 30
    }
  }'
```

### 3. Monitoring temps réel avec GPS
```bash
curl "http://localhost:3000/api/agents/monitor/CurrentLocation?latitude=43.7102&longitude=7.2620"
```

## Intégration avec le système d'alertes

L'agent peut être couplé à un système d'alertes personnalisables qui notifie l'utilisateur:
- Par email/SMS si seuils critiques dépassés
- Via notification push sur application mobile
- Sur dashboard web en temps réel

## Évolutions futures

1. **API de pollen réelle**: Remplacer l'estimation par une vraie API (ex: Breezometer)
2. **Historique**: Stocker les données pour analyse de tendances
3. **Prédictions**: Utiliser ML pour prédire les conditions futures
4. **Notifications push**: Système d'alertes proactif
5. **Personnalisation par profil**: Adapter les seuils selon conditions médicales
6. **Multi-locations**: Surveiller plusieurs endroits simultanément

## Dépendances

- ✅ Services environnement (OpenWeather, WAQI) - déjà implémentés
- ✅ Vertex AI / Gemini - déjà configuré
- ✅ Variables d'environnement requises:
  - `OPENWEATHER_API_KEY`
  - `WAQI_API_KEY`
  - `GCP_PROJECT_ID`
  - `GCP_LOCATION`

## Logging structuré

L'agent utilise un logging structuré pour tracer:
- Appels API aux services externes
- Détection d'alertes
- Analyse IA
- Erreurs et warnings

Exemple de logs:
```
[INFO] Environmental monitoring started for location: Nice
[WARN] OpenWeather API failed: timeout
[INFO] Using default temperature value: 20°C
[INFO] Detected 2 alerts: air_quality, pollen
[INFO] AI analysis completed successfully
[INFO] Health impact: high risk for 4 affected groups
```
