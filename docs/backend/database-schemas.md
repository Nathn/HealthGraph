# Documentation des collections utilisées par la DB Mongo

## patients

Stocke les informations personnelles et médicales du patient.
```json
{
  "_id": "ObjectId",
  "fhirId": "string",            // ID FHIR du patient
  "name": {
    "first": "string",
    "last": "string"
  },
  "birthDate": "date",
  "gender": "string",
  "allergies": ["string"],
  "conditions": ["string"],
  "medications": ["string"],
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

## observations

Enregistre toutes les observations FHIR et mesures de santé.
```json
{
  "_id": "ObjectId",
  "patientId": "ObjectId",
  "type": "string",          // Ex: blood_pressure, blood_sugar
  "value": "number|string",
  "unit": "string",
  "timestamp": "datetime",   // Index temporel
  "source": "FHIR|Device|Agent",
  "createdAt": "datetime"
}
```

## environmental_data

Données collectées par Agent 5 : pollution, pollen, météo.
```json
{
  "_id": "ObjectId",
  "location": "GeoJSON",    // Index géospatial
  "timestamp": "datetime",
  "aqi": "number",
  "pm25": "number",
  "pm10": "number",
  "no2": "number",
  "o3": "number",
  "temperature": "number",
  "humidity": "number",
  "uvIndex": "number",
  "pollen": {
    "trees": "number",
    "grass": "number",
    "weeds": "number"
  }
}
```

## agent_results

Résultats et calculs des agents (pattern analysis, prédiction, parcours de soins).
```json
{
  "_id": "ObjectId",
  "patientId": "ObjectId",
  "agent": "string",        // Agent1..Agent6
  "type": "string",         // Ex: prediction, alert, recommendation
  "value": "mixed",         // JSON libre selon agent
  "score": "number",        // Pour les prédictions
  "timestamp": "datetime",
  "details": "string|JSON"
}
```

## alerts

Alertes envoyées au patient ou médecin via Agent 4.
```json
{
  "_id": "ObjectId",
  "patientId": "ObjectId",
  "type": "string",         // Ex: health_risk, environmental_alert
  "message": "string",
  "severity": "low|medium|high",
  "sentAt": "datetime",
  "resolved": "boolean",
  "resolutionDetails": "string"
}
```

6. audit_logs

Audit et conformité RGPD / HDS.
```json
{
  "_id": "ObjectId",
  "userId": "string",       // Patient ou agent
  "action": "string",       // Ex: read, update, delete
  "target": "string",       // Collection ciblée
  "timestamp": "datetime",
  "success": "boolean",
  "details": "string"
}
```
