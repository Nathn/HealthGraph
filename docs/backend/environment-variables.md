# Variables d'Environnement

> Retour à la [page principale du backend](./README.md).

## 📋 Liste Complète

### Backend Principal

| Variable | Description | Valeur par défaut | Requis |
|----------|-------------|-------------------|---------|
| `NODE_ENV` | Environnement d'exécution | `development` | ✅ |
| `BACKEND_PORT` | Port d'écoute du serveur | `8000` | ✅ |
| `BACKEND_HOST` | Host d'écoute | `localhost` | ✅ |
| `LOG_LEVEL` | Niveau de logging | `debug` | ❌ |
| `LOG_FORMAT` | Format des logs | `json` | ❌ |

### APIs Externes (chargées depuis Vault)

| Variable | Description | Source | Requis |
|----------|-------------|---------|---------|
| `OPENWEATHER_API_KEY` | Clé API OpenWeatherMap | Vault: `healthgraph/api-keys` | ✅ |
| `WAQI_API_KEY` | Clé API World Air Quality Index | Vault: `healthgraph/api-keys` | ✅ |
| `OPENAQ_API_KEY` | Clé API OpenAQ (gratuite) | Vault: `healthgraph/api-keys` | ✅ |

### Vault

| Variable | Description | Valeur par défaut | Requis |
|----------|-------------|-------------------|---------|
| `VAULT_ADDR` | URL du serveur Vault | `http://vault:8200` | ✅ |
| `VAULT_TOKEN` | Token d'authentification | `dev-token-123` | ✅ |

### Base de Données (chargées depuis Vault)

| Variable | Description | Source | Requis |
|----------|-------------|---------|---------|
| `MONGODB_URI` | URI de connexion MongoDB | Vault: `healthgraph/database` | ✅ |
| `MONGODB_USERNAME` | Utilisateur MongoDB | Vault: `healthgraph/database` | ✅ |
| `MONGODB_PASSWORD` | Mot de passe MongoDB | Vault: `healthgraph/database` | ✅ |
| `MONGODB_DATABASE` | Nom de la base | Vault: `healthgraph/database` | ✅ |
| `REDIS_URI` | URI de connexion Redis | Vault: `healthgraph/database` | ❌ |

### Sécurité (chargées depuis Vault)

| Variable | Description | Source | Requis |
|----------|-------------|---------|---------|
| `JWT_SECRET` | Secret pour JWT tokens | Vault: `healthgraph/security` | ✅ |
| `SESSION_SECRET` | Secret pour sessions | Vault: `healthgraph/security` | ✅ |

## 📝 Fichiers de Configuration

### Développement Local - `.env`

Pour le développement local **sans Docker**, créez un fichier `.env` à la racine du dossier `backend/` :

```env
# ==========================================
# BACKEND CONFIGURATION
# ==========================================
NODE_ENV=development
BACKEND_PORT=8000
BACKEND_HOST=localhost
LOG_LEVEL=debug
LOG_FORMAT=pretty

# ==========================================
# API KEYS (Development)
# ==========================================
# Get your key at: https://openweathermap.org/api
OPENWEATHER_API_KEY=your_openweather_api_key_here

# Get your key at: https://aqicn.org/data-platform/token/
WAQI_API_KEY=your_waqi_api_key_here

# OpenAQ is free and doesn't require an API key
OPENAQ_API_KEY=not_required

# ==========================================
# VAULT (si Vault local)
# ==========================================
VAULT_ADDR=http://localhost:8200
VAULT_TOKEN=dev-token-123

# ==========================================
# DATABASE (Development - optionnel)
# ==========================================
MONGODB_URI=mongodb://localhost:27017/healthgraph-dev
MONGODB_USERNAME=admin
MONGODB_PASSWORD=admin123
MONGODB_DATABASE=healthgraph-dev
REDIS_URI=redis://localhost:6379

# ==========================================
# SECURITY (Development)
# ==========================================
JWT_SECRET=dev-jwt-secret-change-in-production
SESSION_SECRET=dev-session-secret-change-in-production
```

### Docker Compose - `.env` (racine du projet)

Pour Docker Compose, le fichier `.env` se trouve à la **racine du projet** :

```env
# ==========================================
# DOCKER COMPOSE CONFIGURATION
# ==========================================
NODE_ENV=development

# Backend
BACKEND_PORT=8000
BACKEND_HOST=0.0.0.0
LOG_LEVEL=debug
LOG_FORMAT=json

# ==========================================
# VAULT CONFIGURATION
# ==========================================
VAULT_ADDR=http://vault:8200
VAULT_TOKEN=dev-token-123
VAULT_PORT=8200

# ==========================================
# MONGODB CONFIGURATION
# ==========================================
MONGODB_USERNAME=admin
MONGODB_PASSWORD=admin123
MONGODB_DATABASE=healthgraph-dev

# ==========================================
# REDIS CONFIGURATION
# ==========================================
REDIS_PORT=6379

# ==========================================
# API KEYS (utilisées par vault-init)
# ==========================================
OPENWEATHER_API_KEY=your_key_here
WAQI_API_KEY=your_key_here
OPENAQ_API_KEY=not_required

# ==========================================
# SECURITY (utilisées par vault-init)
# ==========================================
JWT_SECRET=your-jwt-secret-key
SESSION_SECRET=your-session-secret-key
```

## 🔄 Processus de Chargement

### En Développement Local (sans Docker)

```
1. Fichier .env → dotenv.config()
2. Variables directement dans process.env
3. Pas de connexion Vault (optionnelle)
```

### En Production (avec Docker)

```
1. Fichier .env (racine) → docker-compose
2. Variables passées aux conteneurs
3. vault-init écrit dans Vault depuis .env
4. Backend se connecte à Vault
5. Vault → process.env dans le backend
```

### Ordre de Priorité

1. **Variables d'environnement système** (plus haute priorité)
2. **Secrets Vault** (si connecté)
3. **Fichier .env**
4. **Valeurs par défaut** (dans le code)

## 🔐 Bonnes Pratiques

### ✅ À FAIRE

- **Utiliser Vault** en production pour tous les secrets
- **Générer des secrets forts** (32+ caractères aléatoires)
- **Différencier** les secrets dev/staging/production
- **Rotation régulière** des clés API et secrets
- **Fichier .env** dans `.gitignore`
- **Documentation** des variables requises

### ❌ À NE PAS FAIRE

- ❌ Commiter le fichier `.env` dans Git
- ❌ Utiliser les mêmes secrets en dev et prod
- ❌ Partager les tokens Vault
- ❌ Logger les valeurs des secrets
- ❌ Hard-coder les secrets dans le code
- ❌ Utiliser le mode dev de Vault en production

## 🧪 Tests

Pour les tests, les variables sont mockées dans `src/tests/helpers/setup.ts` :

```typescript
// Variables mockées pour les tests
process.env.NODE_ENV = 'test';
process.env.WAQI_API_KEY = 'test_waqi_key';
process.env.OPENWEATHER_API_KEY = 'test_openweather_key';
process.env.OPENAQ_API_KEY = 'test_openaq_key';
```

Les tests n'appellent jamais les vraies APIs.

## 📚 Validation des Variables

Le backend valide automatiquement les variables au démarrage :

```typescript
// Validation au démarrage
async function startServer() {
  // Charge depuis Vault (vérifie que tous les secrets existent)
  await initializeVault();
  
  // Affiche l'état de la configuration
  console.log(`
🌡️  OpenWeather API: ${process.env.OPENWEATHER_API_KEY ? '✓' : '✗'}
💨 WAQI API: ${process.env.WAQI_API_KEY ? '✓' : '✗'}
🌿 OpenAQ API: ${process.env.OPENAQ_API_KEY ? '✓' : '✗'}
  `);
  
  // Démarre le serveur...
}
```

Si des secrets manquent, le serveur refuse de démarrer avec un message d'erreur explicite.

## 🔍 Débogage

### Vérifier les variables chargées

```typescript
// Afficher les variables (masquer les secrets!)
console.log('Environment:', {
  NODE_ENV: process.env.NODE_ENV,
  PORT: process.env.BACKEND_PORT,
  VAULT_ADDR: process.env.VAULT_ADDR,
  HAS_OPENWEATHER_KEY: !!process.env.OPENWEATHER_API_KEY,
  HAS_WAQI_KEY: !!process.env.WAQI_API_KEY,
});
```

### Tester la connexion Vault

```bash
# Dans le conteneur backend
docker exec -it healthgraph-backend sh
env | grep VAULT
curl -H "X-Vault-Token: $VAULT_TOKEN" $VAULT_ADDR/v1/sys/health
```

### Logs utiles

```bash
# Logs du backend
docker logs healthgraph-backend

# Logs de Vault
docker logs healthgraph-vault

# Logs de l'init Vault
docker logs healthgraph-vault-init
```

## 📖 Références

- [Documentation dotenv](https://github.com/motdotla/dotenv)
- [Docker Compose environment](https://docs.docker.com/compose/environment-variables/)
- [HashiCorp Vault](https://developer.hashicorp.com/vault)
