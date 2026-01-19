# Documentation Backend - HealthGraph AI

## 📚 Vue d'ensemble

Backend Node.js/TypeScript pour l'application HealthGraph AI, fournissant des APIs pour récupérer des données environnementales (météo et qualité de l'air) et gérer les données de santé.

## 🏗️ Architecture

```
backend/
├── src/
│   ├── index.ts                 # Point d'entrée principal
│   ├── api/
│   │   └── routes/              # Routes Express
│   │       ├── index.ts         # Aggregateur de routes
│   │       ├── weather.routes.ts
│   │       ├── air-quality.routes.ts
│   │       └── openaq.routes.ts
│   ├── config/
│   │   └── vault.ts             # Client HashiCorp Vault
│   ├── services/
│   │   └── environment/         # Services APIs externes
│   │       ├── index.ts
│   │       ├── openweather.service.ts
│   │       ├── waqi.service.ts
│   │       └── openaq.service.ts
│   └── tests/                   # Tests unitaires et d'intégration
│       ├── routes/              # Tests des routes API
│       ├── services/            # Tests des services
│       ├── helpers/             # Utilitaires de test
│       └── integration/         # Tests d'intégration
├── Dockerfile
├── package.json
├── tsconfig.json
└── jest.config.js
```

## 🔗 Documentation Détaillée

### Configuration
- [Configuration Vault](./vault-config.md) - Gestion des secrets avec HashiCorp Vault
- [Variables d'environnement](./environment-variables.md) - Liste complète des variables

### APIs & Routes
- [Routes API](./api-routes.md) - Documentation de toutes les routes disponibles
- [Services Environnement](./environment-services.md) - Intégration des APIs externes

### Tests
- [Guide des Tests](./testing-guide.md) - Comment exécuter et créer des tests
- [Couverture de Tests](./test-coverage.md) - État actuel de la couverture

### Déploiement
- [Guide Docker](./docker-guide.md) - Build et déploiement avec Docker
- [Docker Compose](./docker-compose-guide.md) - Stack complète (Backend + Vault + MongoDB + Redis)

## 🚀 Démarrage Rapide

### Prérequis
- Node.js 20+
- npm 10+
- Docker & Docker Compose (pour le déploiement)

### Installation

```bash
cd backend
npm install
```

### Configuration

Créer un fichier `.env` à la racine du projet backend :

```env
NODE_ENV=development
BACKEND_PORT=8000
BACKEND_HOST=localhost

# API Keys (chargées depuis Vault en production)
OPENWEATHER_API_KEY=your_key_here
WAQI_API_KEY=your_key_here
OPENAQ_API_KEY=not_required

# Vault (pour production)
VAULT_ADDR=http://localhost:8200
VAULT_TOKEN=dev-token-123
```

### Lancement

**Mode développement :**
```bash
npm run dev
```

**Mode production :**
```bash
npm run build
npm start
```

**Avec Docker Compose (stack complète) :**
```bash
docker-compose up -d
```

## 🧪 Tests

```bash
# Tous les tests
npm test

# Avec couverture
npm test -- --coverage

# Mode watch
npm test -- --watch

# Tests spécifiques
npm test routes
npm test services
```

## 📊 État Actuel

### ✅ Fonctionnalités Implémentées

- **APIs Environnement** : 3 APIs intégrées (OpenWeather, WAQI, OpenAQ)
- **Routes Express** : 15+ endpoints documentés
- **Gestion des Secrets** : HashiCorp Vault intégré
- **Tests** : 124 tests (65% de couverture)
- **Docker** : Containerisation complète
- **Health Checks** : Monitoring de l'état du serveur

### 🔄 En Cours

- Intégration FHIR pour données de santé
- Agents ML pour analyse prédictive
- Système d'authentification

### 📝 Prochaines Étapes

- Tests E2E avec vraies APIs
- CI/CD Pipeline
- Documentation API (Swagger/OpenAPI)
- Rate limiting et caching

## 🤝 Contribution

Voir le guide de contribution principal du projet.

## 📄 Licence

Voir LICENSE à la racine du projet.
