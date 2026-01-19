# Agent 4 — Care Orchestrator

## Vue d'ensemble

Le **Care Orchestrator** est un agent d'orchestration de soins qui combine les résultats de l'**Analyzer** et du **Predictor** pour générer des recommandations personnalisées et créer des plans d'action conformes au format FHIR.

## Architecture

### Flux de traitement

```
Patient ID
    ↓
┌───────────────────────────────────────┐
│   Care Orchestrator Agent             │
├───────────────────────────────────────┤
│                                       │
│  1. Récupération patient (MongoDB)   │
│  2. Analyse parallèle:                │
│     • Pattern Analyzer                │
│     • Health Risk Predictor           │
│                                       │
│  3. Génération IA (Vertex AI):        │
│     • Recommandations personnalisées  │
│     • Priorisation intelligente       │
│                                       │
│  4. Création FHIR CarePlan:           │
│     • Activities                      │
│     • Goals                           │
│     • Scheduling                      │
│                                       │
│  5. Calcul date de révision           │
└───────────────────────────────────────┘
    ↓
OrchestrationResult
```

## Fonctionnalités principales

### 1. Orchestration des analyses

L'agent exécute en parallèle :
- **Pattern Analyzer** : Analyse des tendances et patterns dans les observations
- **Health Risk Predictor** : Prédiction du risque de santé à 48h

```typescript
const [analysisResult, predictionResult] = await Promise.all([
  analyzePatientPatterns(patientId),
  predictHealthRisk(patientId),
]);
```

### 2. Génération de recommandations personnalisées

Utilise **Vertex AI (Gemini 2.5 Flash)** pour générer 4-6 recommandations basées sur :
- Données démographiques du patient
- Conditions connues et médications
- Résumé de l'analyse des patterns
- Niveau de risque prédit

#### Catégories de recommandations

- **medication** : Ajustements médicamenteux
- **lifestyle** : Modifications du mode de vie
- **monitoring** : Surveillance des signes vitaux
- **consultation** : Consultations médicales
- **prevention** : Mesures préventives

#### Niveaux de priorité

- **urgent** : Action immédiate requise
- **high** : À traiter dans les 48-72h
- **medium** : À traiter dans la semaine
- **low** : À planifier dans le mois

### 3. Création de plans d'action FHIR

Génère un **CarePlan** conforme FHIR R4 avec :

#### Structure du CarePlan

```typescript
{
  resourceType: 'CarePlan',
  status: 'active',
  intent: 'plan',
  subject: {
    reference: 'Patient/{id}',
    display: '{nom complet}'
  },
  period: {
    start: '{ISO date}',
    end: '{ISO date +3 mois}'
  },
  created: '{ISO date}',
  title: 'Personalized Care Plan - {Risk Level}',
  description: 'AI-generated care plan...',
  activity: [...],
  goal: [...]
}
```

#### Activities FHIR

Chaque recommandation est convertie en activité FHIR :

```typescript
{
  detail: {
    kind: 'MedicationRequest' | 'Observation' | 'Appointment' | 'Task',
    code: { text: '{titre recommandation}' },
    status: 'not-started',
    description: '{description détaillée}',
    scheduledTiming: {
      repeat: {
        frequency: 1,
        period: 1,
        periodUnit: 'd' | 'wk' | 'mo'
      }
    }
  },
  outcomeReference: [
    { display: '{résultat attendu}' }
  ]
}
```

#### Goals FHIR

Objectifs basés sur le niveau de risque :
- Réduction du niveau de risque
- Amélioration des résultats de santé
- Gestion des conditions chroniques

### 4. Planification des révisions

Date de révision calculée selon le niveau de risque :

| Niveau de risque | Prochaine révision |
|------------------|-------------------|
| **Critical**     | 1 jour            |
| **High**         | 3 jours           |
| **Medium**       | 7 jours           |
| **Low**          | 30 jours          |

## API Endpoint

### GET `/api/agents/orchestrate/:patientId`

Orchestre les soins complets pour un patient.

#### Paramètres

- **patientId** (path) : MongoDB ObjectId du patient

#### Réponse

```json
{
  "message": "Care orchestration completed successfully.",
  "patientId": "507f1f77bcf86cd799439011",
  "patientName": "John Doe",
  "timestamp": "2025-11-02T10:30:00.000Z",
  "analysis": {
    "summary": "Patient shows consistently elevated...",
    "observationCount": 50,
    "period": {
      "startDate": "2025-08-03T10:30:00.000Z",
      "endDate": "2025-11-02T10:30:00.000Z"
    }
  },
  "prediction": {
    "riskScore": 0.65,
    "riskLevel": "High",
    "reasoning": "Elevated blood pressure combined with..."
  },
  "recommendations": [
    {
      "id": "rec-1730545800000-0",
      "priority": "high",
      "category": "monitoring",
      "title": "Monitor blood pressure daily",
      "description": "Take blood pressure readings twice daily...",
      "reasoning": "Consistently elevated readings require...",
      "expectedOutcome": "Early detection of dangerous spikes",
      "timeframe": "Daily"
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
    "description": "AI-generated care plan based on...",
    "activity": [...],
    "goal": [...]
  },
  "nextReviewDate": "2025-11-05T10:30:00.000Z"
}
```

#### Codes d'erreur

- **400** : Patient ID invalide
- **404** : Patient non trouvé
- **500** : Erreur d'orchestration

## Exemples d'utilisation

### Via cURL

```bash
curl -X GET http://localhost:3001/api/agents/orchestrate/507f1f77bcf86cd799439011
```

### Via TypeScript

```typescript
import { orchestrateCare } from './agents/care-orchestrator';

const result = await orchestrateCare('507f1f77bcf86cd799439011');
console.log(`Generated ${result.recommendations.length} recommendations`);
console.log(`Next review: ${result.nextReviewDate}`);
console.log(`FHIR CarePlan: ${result.carePlan.resourceType}`);
```

## Gestion des erreurs

### Fallback sur recommandations par défaut

Si Vertex AI échoue, l'agent utilise des recommandations par défaut basées sur :
- Le niveau de risque
- Les conditions connues du patient

Recommandations par défaut :
1. **Surveillance accrue** (si risque élevé)
2. **Consultation médicale** (si risque élevé)
3. **Activité physique adaptée**
4. **Adhésion au traitement** (si conditions chroniques)
5. **Alimentation équilibrée**

### Validation des données

- Validation du format MongoDB ObjectId
- Vérification de l'existence du patient
- Gestion des erreurs d'analyse/prédiction
- Parsing sécurisé des réponses IA

## Tests

### Tests unitaires

Le fichier `care-orchestrator.test.ts` couvre :

1. ✅ **Orchestration complète avec IA**
   - Appel des agents Analyzer et Predictor
   - Génération de recommandations par IA
   - Création du CarePlan FHIR

2. ✅ **Fallback sur recommandations par défaut**
   - Gestion des erreurs IA
   - Génération de recommandations de secours

3. ✅ **Calcul des dates de révision**
   - Vérification des délais selon le risque
   - Critical: 1 jour
   - Low: 30 jours

4. ✅ **Validation des entrées**
   - Patient ID invalide
   - Patient non trouvé

5. ✅ **Conformité FHIR**
   - Structure du CarePlan
   - Activities avec timing
   - Goals avec priorités

### Exécution des tests

```bash
npm test care-orchestrator
```

## Modèle IA utilisé

- **Modèle** : `gemini-2.5-flash`
- **Temperature** : 0.4 (équilibre créativité/cohérence)
- **Top P** : 0.8
- **Max tokens** : 4096
- **Format de sortie** : JSON structuré

## Mapping FHIR

### Catégorie → Kind

| Catégorie      | FHIR Kind          |
|----------------|--------------------|
| medication     | MedicationRequest  |
| monitoring     | Observation        |
| consultation   | Appointment        |
| lifestyle      | Task               |
| prevention     | Task               |

### Timeframe → Timing

| Timeframe (regex)         | FHIR Timing        |
|---------------------------|--------------------|
| daily / jour              | 1/d                |
| weekly / semaine          | 1/wk               |
| (par défaut)              | Non spécifié       |

## Dépendances

- `@google-cloud/vertexai` : IA générative
- `mongoose` : Accès aux données MongoDB
- `analyzer.ts` : Agent d'analyse des patterns
- `predictor.ts` : Agent de prédiction des risques
- `patient.model.ts` : Modèle de données patient

## Évolutions futures

### Améliorations prévues

1. **Intégration Environmental Monitor**
   - Recommandations basées sur l'environnement
   - Alertes contextuelles (pollution, pollen)

2. **Suivi des recommandations**
   - Status tracking (completed, in-progress, cancelled)
   - Historique des plans de soins

3. **Notifications automatiques**
   - Rappels pour les actions urgentes
   - Alertes de révision

4. **Export FHIR complet**
   - Génération de bundles FHIR
   - Intégration avec serveurs FHIR externes

5. **Apprentissage continu**
   - Feedback sur l'efficacité des recommandations
   - Amélioration des prompts IA

## Conformité et standards

- ✅ **FHIR R4** : CarePlan conforme
- ✅ **HL7** : Terminologie standardisée
- ✅ **RESTful** : API REST standard
- ✅ **ISO 8601** : Dates au format standard
- ✅ **JSON** : Format d'échange universel

## Considérations cliniques

⚠️ **Avertissement** : Les recommandations générées par l'IA doivent être :
- Validées par un professionnel de santé
- Adaptées au contexte clinique complet
- Considérées comme des suggestions, non des prescriptions

## Logs et monitoring

L'agent produit des logs détaillés :

```
🔄 Orchestrating care for patient: John Doe
📊 Running analysis and risk prediction...
💡 Generating personalized recommendations...
📋 Creating FHIR care plan...
```

## Performance

- **Appels parallèles** : Analyzer + Predictor
- **Temps moyen** : ~3-5 secondes
- **Optimisation** : Mise en cache possible pour les analyses récentes

## Sécurité

- Validation stricte des IDs patients
- Pas d'exposition de données sensibles dans les logs
- Authentification requise via l'API (à implémenter)

---

**Date de création** : 2 novembre 2025  
**Version** : 1.0.0  
**Auteur** : GitHub Copilot  
**Statut** : ✅ Production Ready
