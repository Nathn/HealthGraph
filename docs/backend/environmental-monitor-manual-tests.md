# Tests manuels - Agent de Monitoring Environnemental

## Configuration préalable

Assurez-vous que les variables d'environnement suivantes sont configurées dans `.env`:
```env
OPENWEATHER_API_KEY=your_key
WAQI_API_KEY=your_key
GCP_PROJECT_ID=sonorous-key-475111-j1
GCP_LOCATION=us-central1
```

## Lancer le serveur

```bash
cd backend
npm run dev
```

## Test 1: Monitoring simple par ville

### Requête
```bash
curl http://localhost:3000/api/agents/monitor/Nice
```

### Résultat attendu
- Status: 200 OK
- JSON avec conditions actuelles
- Alertes si conditions défavorables
- Analyse IA en français
- Impact sur la santé

## Test 2: Monitoring avec coordonnées GPS (Nice, France)

### Requête
```bash
curl "http://localhost:3000/api/agents/monitor/Nice?latitude=43.7102&longitude=7.2620"
```

### Résultat attendu
- Status: 200 OK
- Champ `coordinates` présent avec lat/lon
- Données plus précises basées sur les coordonnées

## Test 3: Seuils personnalisés (personne asthmatique)

### Requête
```bash
curl -X GET http://localhost:3000/api/agents/monitor/Nice \
  -H "Content-Type: application/json" \
  -d '{
    "userThresholds": {
      "aqiMax": 100,
      "pollenMax": 6,
      "temperatureMax": 30
    }
  }'
```

### Résultat attendu
- Status: 200 OK
- Plus d'alertes déclenchées avec des seuils bas
- Recommandations adaptées aux personnes sensibles

## Test 4: Seuils très stricts (simulation alerte critique)

### Requête
```bash
curl -X GET http://localhost:3000/api/agents/monitor/Nice \
  -H "Content-Type: application/json" \
  -d '{
    "userThresholds": {
      "aqiMax": 50,
      "pollenMax": 3,
      "temperatureMin": 15,
      "temperatureMax": 25
    }
  }'
```

### Résultat attendu
- Status: 200 OK
- Multiples alertes déclenchées
- Niveau de risque élevé
- Actions préventives nombreuses

## Test 5: Ville avec pollution élevée (ex: Delhi, Beijing)

### Requête
```bash
curl http://localhost:3000/api/agents/monitor/Beijing
```

### Résultat attendu
- Status: 200 OK
- AQI probablement > 150
- Alertes de qualité d'air
- Recommandations pour limiter exposition

## Test 6: Validation - Location manquante

### Requête
```bash
curl http://localhost:3000/api/agents/monitor/
```

### Résultat attendu
- Status: 404 Not Found (route inexistante)

## Test 7: Gestion d'erreur - Ville inexistante

### Requête
```bash
curl http://localhost:3000/api/agents/monitor/VilleInexistante123
```

### Résultat attendu
- Status: 500 Internal Server Error
- Message d'erreur explicite

## Test 8: Comparaison avec endpoint predict-risk

### Requête 1: Monitoring
```bash
curl http://localhost:3000/api/agents/monitor/Nice
```

### Requête 2: Prédiction avec données du monitoring
```bash
curl -X POST http://localhost:3000/api/agents/predict-risk \
  -H "Content-Type: application/json" \
  -d '{
    "patient": {
      "age": 65,
      "conditions": ["asthma", "allergies"]
    },
    "environment": {
      "aqi": 165,
      "pollen": 8,
      "temperature": 28
    }
  }'
```

### Résultat attendu
- Les deux endpoints se complètent
- Le monitoring donne l'état actuel
- La prédiction donne le risque personnalisé pour le patient

## Vérifications de cohérence

### 1. Niveaux AQI
- AQI 0-50: "Good"
- AQI 51-100: "Moderate"
- AQI 101-150: "Unhealthy for Sensitive Groups"
- AQI 151-200: "Unhealthy"
- AQI 201-300: "Very Unhealthy"
- AQI 301+: "Hazardous"

### 2. Sévérité des alertes
- `low`: Conditions normales
- `medium`: Attention pour groupes sensibles
- `high`: Actions préventives recommandées
- `critical`: Danger, rester à l'intérieur

### 3. Groupes affectés logiques
- AQI élevé → Asthmatiques, âgées, enfants
- Pollen élevé → Allergiques
- Température élevée → Âgées, cardiaques, enfants
- Température basse → Âgées, sans-abris, fragiles

### 4. Actions préventives pertinentes
- Correspondent aux alertes détectées
- Concrètes et actionnables
- En français

## Performance

### Test de temps de réponse
```bash
time curl http://localhost:3000/api/agents/monitor/Nice
```

Temps attendu: < 3 secondes (appels API + analyse IA)

## Logging

Vérifier dans les logs du serveur:
- Appels aux APIs externes
- Détection des alertes
- Succès/échec de l'analyse IA
- Erreurs éventuelles

## Cas limites à tester

1. **Très bonne qualité**: AQI = 20, temp = 20°C, pollen = 2
   - Peu ou pas d'alertes
   - Niveau de risque "low"

2. **Conditions extrêmes**: AQI = 250, temp = 40°C, pollen = 10
   - Multiples alertes "critical"
   - Niveau de risque "critical"
   - Actions préventives nombreuses

3. **Hiver froid**: temp = -5°C
   - Alerte température basse
   - Recommandations pour le froid

4. **Canicule**: temp = 42°C
   - Alerte température haute "critical"
   - Recommandations hydratation

## Intégration continue

Ces tests peuvent être automatisés dans le pipeline CI/CD:
```bash
npm run test:integration
```
