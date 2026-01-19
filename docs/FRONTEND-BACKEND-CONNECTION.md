# 🔌 Guide de Connexion Frontend-Backend

Ce guide explique comment le frontend Next.js est connecté au backend Express et comment utiliser l'application complète.

## 📋 Architecture

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│   Frontend      │         │     Backend      │         │   External APIs │
│   Next.js       │ ◄─────► │     Express      │ ◄─────► │   (Weather,     │
│   (Port 3000)   │  HTTP   │   (Port 8000)    │  HTTP   │    Air Quality) │
└─────────────────┘         └──────────────────┘         └─────────────────┘
                                     │
                                     ▼
                            ┌──────────────────┐
                            │    MongoDB       │
                            │    Vault         │
                            └──────────────────┘
```

## 🚀 Démarrage Rapide

### 1. Configuration des variables d'environnement

**Backend** (`backend/.env`):
```bash
# Base
NODE_ENV=development
BACKEND_PORT=8000
BACKEND_HOST=localhost

# MongoDB
MONGODB_URI=mongodb://localhost:27017/healthgraph

# Vault
VAULT_ADDR=http://localhost:8200
VAULT_TOKEN=dev-token-123

# Les clés API sont stockées dans Vault
# Voir docs/backend/vault-config.md pour plus de détails
```

**Frontend** (`frontend/.env.local`):
```bash
# URL de l'API backend
NEXT_PUBLIC_API_URL=http://localhost:8000

# Environnement
NODE_ENV=development
```

### 2. Lancer l'application avec Docker Compose

```bash
# À la racine du projet
docker-compose up -d

# Attendre que tous les services démarrent (30-40s)
# Vérifier les logs
docker-compose logs -f
```

### 3. Ou lancer manuellement

**Terminal 1 - Backend:**
```bash
cd backend
npm install
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm install
npm run dev
```

### 4. Importer des données de test

```bash
# Utiliser l'agent DataCollector pour importer des patients depuis FHIR
curl -X POST http://localhost:8000/api/agents/collect \
  -H "Content-Type: application/json" \
  -d '{"numPatients": 10}'
```

### 5. Accéder à l'application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **Health Check**: http://localhost:8000/health

## 📡 Services API Frontend

Le frontend utilise plusieurs services API pour communiquer avec le backend :

### `api-client.ts`
Client HTTP de base avec gestion d'erreurs et retry logic.

```typescript
import apiClient from '@/lib/api-client';

// Exemple d'utilisation
const data = await apiClient.get('/api/patients');
```

### `patients-api.ts`
Gestion des patients et observations.

```typescript
import { getPatients, getPatientById } from '@/lib/patients-api';

// Récupérer tous les patients
const patients = await getPatients(1, 10);

// Récupérer un patient spécifique
const patient = await getPatientById('patient-id');
```

### `environment-api.ts`
Données environnementales (météo, qualité de l'air).

```typescript
import { getCurrentWeather, getAirQualityByCity } from '@/lib/environment-api';

// Météo actuelle
const weather = await getCurrentWeather('Paris', 'FR');

// Qualité de l'air
const airQuality = await getAirQualityByCity('Paris');
```

### `agents-api.ts`
Agents IA pour prédiction et analyse.

```typescript
import { 
  predictHealthRisk, 
  monitorEnvironment,
  analyzePatientPatterns,
  orchestrateCare 
} from '@/lib/agents-api';

// Prédire les risques
const prediction = await predictHealthRisk('patient-id');

// Surveiller l'environnement
const monitoring = await monitorEnvironment({ location: 'Paris' });
```

## 🗺️ Pages de l'Application

### 1. **Dashboard Patient** (`/dashboard`)
- **API utilisées**: 
  - `GET /api/patients` - Liste des patients
  - `GET /api/patients/:id/full` - Patient avec observations
- **Fonctionnalités**:
  - Sélection de patient
  - Affichage des observations
  - Conditions chroniques
  - Médications actuelles

### 2. **Vue Environnement** (`/environnement`)
- **API utilisées**:
  - `GET /api/weather/current` - Météo actuelle
  - `GET /api/weather/forecast` - Prévisions 5 jours
  - `GET /api/air-quality/city` - Qualité de l'air
- **Fonctionnalités**:
  - Météo en temps réel
  - Indice de qualité de l'air (AQI)
  - Prévisions
  - Alertes contextuelles

### 3. **Alertes Prédictives** (`/alertes`)
- **API utilisées**:
  - `POST /api/agents/predict-risk` - Prédiction de risques
  - `GET /api/agents/monitor/:location` - Monitoring environnemental
- **Fonctionnalités**:
  - Score de risque global
  - Facteurs contributifs
  - Alertes environnementales
  - Recommandations personnalisées

### 4. **Health Twin - Simulation** (`/simulation`)
- **API utilisées**:
  - `GET /api/agents/analyze/:patientId` - Analyse de patterns
- **Fonctionnalités**:
  - Analyse des données patient
  - Simulation d'impact
  - Projections à 6 mois
  - Recommandations personnalisées

### 5. **Corrélations** (`/correlations`)
- **API utilisées**:
  - `GET /api/agents/orchestrate/:patientId` - Orchestration de soins
- **Fonctionnalités**:
  - Plan de soins complet
  - Corrélations détectées
  - Recommandations globales
  - Visualisations

## 🔧 Composants Réutilisables

### LoadingSpinner
```tsx
import LoadingSpinner, { LoadingPage, LoadingCard } from '@/components/ui/LoadingSpinner';

// Spinner simple
<LoadingSpinner size="lg" />

// Page de chargement complète
<LoadingPage message="Chargement..." />

// Card de chargement
<LoadingCard message="Chargement des données..." />
```

### ErrorMessage
```tsx
import ErrorMessage, { ErrorPage, ErrorCard } from '@/components/ui/ErrorMessage';

// Message d'erreur simple
<ErrorMessage 
  title="Erreur"
  message="Une erreur est survenue"
  onRetry={() => refetch()}
/>

// Page d'erreur complète
<ErrorPage 
  title="Erreur de chargement"
  message={error}
  onRetry={loadData}
/>
```

## 🧪 Tests des API

### Tester les endpoints backend

```bash
# Health check
curl http://localhost:8000/health

# Liste des patients
curl http://localhost:8000/api/patients

# Météo
curl "http://localhost:8000/api/weather/current?city=Paris"

# Qualité de l'air
curl "http://localhost:8000/api/air-quality/city?city=Paris"

# Prédiction de risque (POST)
curl -X POST http://localhost:8000/api/agents/predict-risk \
  -H "Content-Type: application/json" \
  -d '{"patientId": "patient-id-here"}'
```

## 🐛 Dépannage

### Le frontend ne peut pas se connecter au backend

1. Vérifier que le backend est bien démarré sur le port 8000
2. Vérifier la variable `NEXT_PUBLIC_API_URL` dans `.env.local`
3. Vérifier les CORS dans le backend (déjà configuré pour accepter toutes les origines en dev)

### Erreur "No patients found"

1. Lancer l'agent DataCollector pour importer des patients:
```bash
curl -X POST http://localhost:8000/api/agents/collect \
  -H "Content-Type: application/json" \
  -d '{"numPatients": 10}'
```

### Erreur API externes (Weather, Air Quality)

1. Vérifier que les clés API sont configurées dans Vault
2. Voir `docs/backend/vault-config.md` pour la configuration

### Erreur MongoDB

1. Vérifier que MongoDB est démarré
2. Vérifier la connexion dans les logs backend
3. Si utilisation de Docker: `docker-compose logs mongodb`

## 📚 Documentation Complète

- [Backend API Routes](../backend/api-routes.md) - Documentation complète des routes API
- [Vault Configuration](../backend/vault-config.md) - Configuration des secrets
- [Environment Variables](../backend/environment-variables.md) - Variables d'environnement
- [Docker Guide](../backend/docker-guide.md) - Guide Docker Compose

## 🎯 Prochaines Étapes

1. **Ajouter des graphiques**: Intégrer une bibliothèque comme Chart.js ou Recharts
2. **Améliorer les visualisations**: Utiliser D3.js pour des visualisations avancées
3. **Ajouter l'authentification**: JWT tokens avec NextAuth.js
4. **Implémenter le cache**: Redis pour le cache des données API
5. **Tests E2E**: Playwright ou Cypress pour les tests d'intégration

## 💡 Conseils de Développement

- Utiliser les React DevTools pour déboguer les composants
- Utiliser les Network tabs des DevTools pour inspecter les requêtes API
- Activer les logs détaillés du backend en mode développement
- Utiliser `console.log` stratégiquement (ou mieux, un logger comme Winston)

## 🤝 Contribution

Pour contribuer au projet:
1. Créer une branche feature
2. Implémenter les changements
3. Tester localement
4. Créer une Pull Request

---

**Note**: Cette application est un prototype. En production, il faudrait:
- Ajouter l'authentification et l'autorisation
- Implémenter le rate limiting
- Ajouter des logs structurés
- Mettre en place du monitoring (Prometheus, Grafana)
- Configurer HTTPS/TLS
- Optimiser les performances avec du caching
