# Tests Manuels - Care Orchestrator Agent

Ce document décrit les tests manuels pour valider le fonctionnement de l'agent Care Orchestrator.

## Prérequis

1. Backend démarré : `docker-compose up` ou `npm run dev`
2. Base de données MongoDB avec des patients
3. Au moins un patient avec des observations (via Data Collector)

## 1. Récupérer un ID de patient

### Via MongoDB Compass ou mongosh

```javascript
use healthgraph
db.patients.findOne({}, {_id: 1, name: 1, conditions: 1})
```

Exemple de résultat :
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": { "first": "John", "last": "Doe" },
  "conditions": ["Hypertension", "Type 2 Diabetes"]
}
```

### Via l'API

```bash
curl -X GET http://localhost:3001/api/patients
```

## 2. Test complet de l'orchestration

### Requête

```bash
curl -X GET "http://localhost:3001/api/agents/orchestrate/507f1f77bcf86cd799439011" \
  -H "Content-Type: application/json" | jq
```

### Réponse attendue

```json
{
  "message": "Care orchestration completed successfully.",
  "patientId": "507f1f77bcf86cd799439011",
  "patientName": "John Doe",
  "timestamp": "2025-11-02T10:30:00.000Z",
  "analysis": {
    "summary": "The patient shows consistently elevated blood pressure readings...",
    "observationCount": 50,
    "period": {
      "startDate": "2025-08-03T10:30:00.000Z",
      "endDate": "2025-11-02T10:30:00.000Z"
    }
  },
  "prediction": {
    "riskScore": 0.65,
    "riskLevel": "High",
    "reasoning": "Elevated blood pressure combined with diabetes increases cardiovascular risk."
  },
  "recommendations": [
    {
      "id": "rec-1730545800000-0",
      "priority": "high",
      "category": "monitoring",
      "title": "Monitor blood pressure daily",
      "description": "Take blood pressure readings twice daily and log the results",
      "reasoning": "Consistently elevated readings require close monitoring",
      "expectedOutcome": "Early detection of dangerous spikes",
      "timeframe": "Daily"
    },
    {
      "id": "rec-1730545800000-1",
      "priority": "urgent",
      "category": "consultation",
      "title": "Schedule urgent cardiology consultation",
      "description": "Book an appointment with a cardiologist within 48 hours",
      "reasoning": "High cardiovascular risk requires specialist evaluation",
      "expectedOutcome": "Adjustment of treatment plan",
      "timeframe": "Within 48 hours"
    }
  ],
  "carePlan": {
    "resourceType": "CarePlan",
    "status": "active",
    "intent": "plan",
    "subject": {
      "reference": "Patient/507f1f77bcf86cd799439011",
      "display": "John Doe"
    },
    "period": {
      "start": "2025-11-02T10:30:00.000Z",
      "end": "2026-02-02T10:30:00.000Z"
    },
    "created": "2025-11-02T10:30:00.000Z",
    "title": "Personalized Care Plan - High Risk",
    "description": "AI-generated care plan based on patient analysis and high risk prediction",
    "activity": [
      {
        "detail": {
          "kind": "Observation",
          "code": { "text": "Monitor blood pressure daily" },
          "status": "not-started",
          "description": "Take blood pressure readings twice daily and log the results",
          "scheduledTiming": {
            "repeat": { "frequency": 1, "period": 1, "periodUnit": "d" }
          }
        },
        "outcomeReference": [
          { "display": "Early detection of dangerous spikes" }
        ]
      }
    ],
    "goal": [
      {
        "description": { "text": "Reduce health risk from High level" },
        "priority": { "text": "high-priority" }
      },
      {
        "description": { "text": "Improve overall health outcomes through preventive care" },
        "priority": { "text": "medium-priority" }
      },
      {
        "description": { "text": "Manage chronic conditions: Hypertension, Type 2 Diabetes" },
        "priority": { "text": "high-priority" }
      }
    ]
  },
  "nextReviewDate": "2025-11-05T10:30:00.000Z"
}
```

## 3. Validation des résultats

### ✅ Vérifications structurelles

- [ ] La réponse contient `message`, `patientId`, `patientName`
- [ ] `timestamp` est au format ISO 8601
- [ ] `analysis` contient `summary`, `observationCount`, `period`
- [ ] `prediction` contient `riskScore`, `riskLevel`, `reasoning`
- [ ] `recommendations` est un tableau non vide
- [ ] `carePlan` a le `resourceType: "CarePlan"`
- [ ] `nextReviewDate` est une date future

### ✅ Vérifications du contenu

- [ ] Le nombre d'observations dans `analysis.observationCount` est cohérent
- [ ] Le `riskScore` est entre 0 et 1
- [ ] Le `riskLevel` est l'un de : Low, Medium, High, Critical
- [ ] Chaque recommandation a un `id`, `priority`, `category`, `title`, `description`
- [ ] Les priorités sont cohérentes avec le niveau de risque

### ✅ Vérifications FHIR

- [ ] `carePlan.status` est "active"
- [ ] `carePlan.intent` est "plan"
- [ ] `carePlan.subject.reference` correspond au patient ID
- [ ] `carePlan.activity` contient au moins une activité
- [ ] Chaque activité a un `detail` avec `kind`, `code`, `status`, `description`
- [ ] `carePlan.goal` contient au moins un objectif
- [ ] Les dates `period.start` et `period.end` sont valides

### ✅ Vérifications de la logique métier

- [ ] Si `riskLevel` est "Critical" ou "High", au moins une recommandation "urgent" ou "high"
- [ ] `nextReviewDate` correspond au niveau de risque :
  - Critical → +1 jour
  - High → +3 jours
  - Medium → +7 jours
  - Low → +30 jours
- [ ] Les recommandations sont pertinentes par rapport aux conditions du patient

## 4. Tests de cas limites

### 4.1 Patient sans observations

```bash
# Créer un patient sans observations
curl -X POST http://localhost:3001/api/patients \
  -H "Content-Type: application/json" \
  -d '{
    "name": { "first": "Test", "last": "NoObs" },
    "birthDate": "1990-01-01",
    "gender": "male",
    "conditions": [],
    "medications": []
  }'

# Orchestrer (devrait utiliser des recommandations par défaut)
curl -X GET http://localhost:3001/api/agents/orchestrate/{NEW_PATIENT_ID}
```

**Comportement attendu** :
- `analysis.observationCount` = 0
- `analysis.summary` mentionne l'absence d'observations
- `recommendations` contient des recommandations par défaut génériques

### 4.2 Patient ID invalide

```bash
curl -X GET http://localhost:3001/api/agents/orchestrate/invalid-id
```

**Réponse attendue** :
```json
{
  "error": "Invalid patient ID format"
}
```
Status : 500

### 4.3 Patient inexistant

```bash
curl -X GET http://localhost:3001/api/agents/orchestrate/507f1f77bcf86cd799439999
```

**Réponse attendue** :
```json
{
  "error": "Patient with ID 507f1f77bcf86cd799439999 not found"
}
```
Status : 500

## 5. Test de performance

### Mesurer le temps de réponse

```bash
time curl -X GET "http://localhost:3001/api/agents/orchestrate/507f1f77bcf86cd799439011" \
  -o /dev/null -s -w "Time: %{time_total}s\n"
```

**Performance attendue** :
- Temps de réponse : 3-5 secondes
- Appels parallèles (Analyzer + Predictor) : ~2-3 secondes
- Génération IA : ~1-2 secondes

## 6. Test d'intégration avec les autres agents

### 6.1 Scénario complet

```bash
# 1. Collecter des données FHIR
curl -X POST http://localhost:3001/api/agents/collect \
  -H "Content-Type: application/json" \
  -d '{"numPatients": 5}'

# 2. Récupérer l'ID du premier patient
PATIENT_ID=$(curl -s http://localhost:3001/api/patients | jq -r '.[0]._id')

# 3. Analyser le patient
curl -X GET "http://localhost:3001/api/agents/analyze/$PATIENT_ID" | jq

# 4. Prédire le risque
curl -X POST http://localhost:3001/api/agents/predict-risk \
  -H "Content-Type: application/json" \
  -d "{\"patientId\": \"$PATIENT_ID\"}" | jq

# 5. Orchestrer les soins
curl -X GET "http://localhost:3001/api/agents/orchestrate/$PATIENT_ID" | jq
```

### 6.2 Vérification de la cohérence

Les résultats de l'orchestration doivent être cohérents avec :
- Le résumé d'analyse (`/analyze`)
- La prédiction de risque (`/predict-risk`)

## 7. Validation FHIR

### Outil de validation

Utiliser un validateur FHIR pour vérifier la conformité du CarePlan :

```bash
# Extraire le CarePlan
curl -X GET "http://localhost:3001/api/agents/orchestrate/$PATIENT_ID" | \
  jq '.carePlan' > care_plan.json

# Valider avec un outil FHIR (ex: fhir-validator)
java -jar validator_cli.jar care_plan.json -version 4.0.1
```

## 8. Tests de charge (optionnel)

### Avec Apache Bench

```bash
ab -n 10 -c 2 http://localhost:3001/api/agents/orchestrate/507f1f77bcf86cd799439011
```

**Résultats attendus** :
- Toutes les requêtes devraient réussir (200 OK)
- Temps moyen : 3-5 secondes
- Pas d'erreurs de timeout

## 9. Logs et debugging

### Vérifier les logs du backend

```bash
# Si Docker
docker logs healthgraph-backend -f

# Si npm run dev
# Les logs apparaissent dans le terminal
```

**Logs attendus** :
```
🔄 Orchestrating care for patient: John Doe
📊 Running analysis and risk prediction...
💡 Generating personalized recommendations...
📋 Creating FHIR care plan...
```

## 10. Export et sauvegarde

### Sauvegarder le résultat

```bash
curl -X GET "http://localhost:3001/api/agents/orchestrate/$PATIENT_ID" > \
  orchestration_result_$(date +%Y%m%d_%H%M%S).json
```

### Vérifier la taille de la réponse

```bash
curl -X GET "http://localhost:3001/api/agents/orchestrate/$PATIENT_ID" \
  -o /dev/null -s -w "Size: %{size_download} bytes\n"
```

**Taille attendue** : 5-15 KB selon le nombre de recommandations

## Checklist finale

- [ ] ✅ Tous les tests structurels passent
- [ ] ✅ Les recommandations sont pertinentes
- [ ] ✅ Le CarePlan FHIR est valide
- [ ] ✅ Les cas limites sont gérés correctement
- [ ] ✅ Le temps de réponse est acceptable
- [ ] ✅ Les logs sont clairs et informatifs
- [ ] ✅ L'intégration avec les autres agents fonctionne

---

**Dernière mise à jour** : 2 novembre 2025  
**Version** : 1.0.0
