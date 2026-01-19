# Guide Docker Compose

> Retour à la [page principale du backend](./README.md).

## 📖 Vue d'ensemble

Docker Compose orchestre toute la stack HealthGraph AI : Backend, Vault, MongoDB, Redis et l'initialisation automatique.

## 🏗️ Architecture de la Stack

```
┌──────────────────────────────────────────────────────┐
│              HealthGraph Stack                       │
├──────────────────────────────────────────────────────┤
│                                                      │
│  ┌──────────┐   ┌──────────┐   ┌───────────────┐  │
│  │ Backend  │   │  Vault   │   │  Vault-Init   │  │
│  │ Node.js  │──▶│ HashiCorp│◀──│  Alpine       │  │
│  │ :8000    │   │ :8200    │   │  (one-shot)   │  │
│  └─────┬────┘   └──────────┘   └───────────────┘  │
│        │                                            │
│        ├─────────────┬──────────────┐              │
│        │             │              │              │
│  ┌─────▼────┐  ┌────▼─────┐  ┌────▼────┐         │
│  │ MongoDB  │  │  Redis   │  │ Network │         │
│  │ :27017   │  │  :6379   │  │         │         │
│  └──────────┘  └──────────┘  └─────────┘         │
│                                                      │
└──────────────────────────────────────────────────────┘
```

## 📄 docker-compose.yml

Le fichier est situé à la **racine du projet** : `docker-compose.yml`

### Services Définis

1. **mongodb** - Base de données
2. **vault** - Gestion des secrets
3. **vault-init** - Initialisation automatique de Vault
4. **redis** - Cache et sessions
5. **backend** - API Node.js

## 🚀 Commandes Essentielles

### Démarrage

```bash
# Démarrer toute la stack
docker-compose up -d

# Démarrer avec rebuild
docker-compose up -d --build

# Démarrer sans détach (logs visibles)
docker-compose up

# Démarrer un service spécifique
docker-compose up -d backend
```

### Arrêt

```bash
# Arrêter tous les services
docker-compose down

# Arrêter et supprimer les volumes (⚠️ efface les données)
docker-compose down -v

# Arrêter un service spécifique
docker-compose stop backend
```

### Gestion

```bash
# Voir l'état des services
docker-compose ps

# Logs de tous les services
docker-compose logs

# Logs d'un service spécifique
docker-compose logs backend
docker-compose logs -f vault  # Mode follow

# Restart un service
docker-compose restart backend

# Rebuild un service
docker-compose build backend
docker-compose up -d --build backend
```

## 🔧 Configuration des Services

### Backend

```yaml
backend:
  build:
    context: ./backend
    dockerfile: Dockerfile
  container_name: healthgraph-backend
  ports:
    - "${BACKEND_PORT:-8000}:8000"
  environment:
    NODE_ENV: ${NODE_ENV:-development}
    BACKEND_PORT: ${BACKEND_PORT:-8000}
    BACKEND_HOST: 0.0.0.0
    
    # Connexion Vault
    VAULT_ADDR: http://vault:8200
    VAULT_TOKEN: ${VAULT_TOKEN:-dev-token-123}
  volumes:
    - ./backend:/app
    - /app/node_modules  # Named volume pour node_modules
  networks:
    - healthgraph-network
  depends_on:
    - mongodb
    - redis
    - vault
    - vault-init
  healthcheck:
    test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:8000/health"]
    interval: 30s
    timeout: 10s
    retries: 3
    start_period: 40s
```

**Points clés:**
- Port configurable via `BACKEND_PORT` (défaut: 8000)
- Volumes montés pour hot-reload en dev
- Health check automatique
- Dépend de Vault pour les secrets

### Vault

```yaml
vault:
  image: hashicorp/vault:latest
  container_name: healthgraph-vault
  ports:
    - "${VAULT_PORT:-8200}:8200"
  environment:
    VAULT_DEV_ROOT_TOKEN_ID: ${VAULT_TOKEN:-dev-token-123}
    VAULT_DEV_LISTEN_ADDRESS: 0.0.0.0:8200
  cap_add:
    - IPC_LOCK
  networks:
    - healthgraph-network
  command: server -dev
```

**Points clés:**
- Mode dev (⚠️ ne pas utiliser en production!)
- Token par défaut: `dev-token-123`
- Pas de volume = données perdues au restart
- IPC_LOCK pour la sécurité mémoire

### Vault-Init

```yaml
vault-init:
  image: alpine:latest
  container_name: healthgraph-vault-init
  depends_on:
    - vault
  volumes:
    - ./scripts:/scripts:ro
    - /var/run/docker.sock:/var/run/docker.sock
  env_file: .env
  networks:
    - healthgraph-network
  entrypoint: ["/bin/sh", "-c"]
  command:
    - |
      apk add --no-cache docker-cli bash
      chmod +x /scripts/init-vault.sh || true
      cd /scripts && ./init-vault.sh
  restart: "no"
```

**Points clés:**
- Service "one-shot" (s'arrête après exécution)
- Monte le script `init-vault.sh`
- Crée tous les secrets dans Vault
- restart: "no" → ne redémarre pas automatiquement

### MongoDB

```yaml
mongodb:
  image: mongo:7.0
  container_name: healthgraph-mongodb
  ports:
    - "27017:27017"
  environment:
    MONGO_INITDB_ROOT_USERNAME: ${MONGODB_USERNAME:-admin}
    MONGO_INITDB_ROOT_PASSWORD: ${MONGODB_PASSWORD:-admin123}
    MONGO_INITDB_DATABASE: ${MONGODB_DATABASE:-healthgraph-dev}
  volumes:
    - mongodb_data:/data/db
  networks:
    - healthgraph-network
  healthcheck:
    test: echo 'db.runCommand("ping").ok' | mongosh localhost:27017/test --quiet
    interval: 10s
    timeout: 5s
    retries: 5
```

**Points clés:**
- Volume persistant `mongodb_data`
- Credentials configurables via .env
- Health check avec mongosh

### Redis

```yaml
redis:
  image: redis:7-alpine
  container_name: healthgraph-redis
  ports:
    - "${REDIS_PORT:-6379}:6379"
  volumes:
    - redis_data:/data
  networks:
    - healthgraph-network
  healthcheck:
    test: ["CMD", "redis-cli", "ping"]
    interval: 10s
    timeout: 5s
    retries: 5
```

**Points clés:**
- Image Alpine (légère)
- Volume persistant `redis_data`
- Health check simple

## 🌐 Network

```yaml
networks:
  healthgraph-network:
    driver: bridge
```

Tous les services communiquent via ce réseau interne.

**Communication inter-services:**
- Backend → Vault: `http://vault:8200`
- Backend → MongoDB: `mongodb://mongodb:27017`
- Backend → Redis: `redis://redis:6379`

## 💾 Volumes

```yaml
volumes:
  mongodb_data:    # Données MongoDB
  redis_data:      # Données Redis
```

**Gestion des volumes:**

```bash
# Lister les volumes
docker volume ls

# Inspecter un volume
docker volume inspect healthgraph_mongodb_data

# Supprimer les volumes (⚠️ perte de données)
docker-compose down -v

# Backup MongoDB
docker exec healthgraph-mongodb mongodump --out=/data/backup

# Restore MongoDB
docker exec healthgraph-mongodb mongorestore /data/backup
```

## 🔐 Variables d'Environnement

### Fichier .env (racine du projet)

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

# Vault
VAULT_ADDR=http://vault:8200
VAULT_TOKEN=dev-token-123
VAULT_PORT=8200

# MongoDB
MONGODB_USERNAME=admin
MONGODB_PASSWORD=admin123
MONGODB_DATABASE=healthgraph-dev

# Redis
REDIS_PORT=6379

# API Keys (utilisées par vault-init)
OPENWEATHER_API_KEY=your_key_here
WAQI_API_KEY=your_key_here
OPENAQ_API_KEY=not_required

# Security (utilisées par vault-init)
JWT_SECRET=your-jwt-secret-key
SESSION_SECRET=your-session-secret-key
```

## 📊 Workflow de Démarrage

```
1. docker-compose up -d
   │
   ├─▶ MongoDB starts (:27017)
   ├─▶ Redis starts (:6379)
   ├─▶ Vault starts (:8200 - dev mode)
   │
   └─▶ Vault-Init runs
       ├─ Waits for Vault to be ready
       ├─ Enables KV v2 engine
       ├─ Writes all secrets from .env
       └─ Exits (restart: no)
   
   └─▶ Backend starts (:8000)
       ├─ Connects to Vault
       ├─ Loads secrets into process.env
       ├─ Starts Express server
       └─ Ready to accept requests ✅
```

## 🧪 Tests et Validation

### Vérifier que tout fonctionne

```bash
# 1. Démarrer la stack
docker-compose up -d

# 2. Attendre que tout soit prêt (30-40s)
sleep 40

# 3. Vérifier l'état des services
docker-compose ps

# 4. Tester le backend
curl http://localhost:8000/health

# 5. Tester Vault
curl http://localhost:8000/api/weather/test
curl http://localhost:8000/api/air-quality/test
curl http://localhost:8000/api/openaq/test

# 6. Vérifier les logs
docker-compose logs backend | grep "Server running"
docker-compose logs vault-init | grep "All secrets written"
```

### Tests Automatiques

**Script: `scripts/test-stack.sh`**

```bash
#!/bin/bash

echo "🚀 Testing HealthGraph Stack..."

# Test MongoDB
echo -n "MongoDB: "
docker exec healthgraph-mongodb mongosh --eval "db.adminCommand('ping')" > /dev/null 2>&1 && echo "✅" || echo "❌"

# Test Redis
echo -n "Redis: "
docker exec healthgraph-redis redis-cli ping > /dev/null 2>&1 && echo "✅" || echo "❌"

# Test Vault
echo -n "Vault: "
curl -s http://localhost:8200/v1/sys/health > /dev/null && echo "✅" || echo "❌"

# Test Backend
echo -n "Backend: "
curl -s http://localhost:8000/health | grep -q "healthy" && echo "✅" || echo "❌"

# Test APIs
echo -n "Weather API: "
curl -s "http://localhost:8000/api/weather/test" | grep -q "ok" && echo "✅" || echo "❌"

echo -n "WAQI API: "
curl -s "http://localhost:8000/api/air-quality/test" | grep -q "ok" && echo "✅" || echo "❌"

echo -n "OpenAQ API: "
curl -s "http://localhost:8000/api/openaq/test" | grep -q "ok" && echo "✅" || echo "❌"

echo ""
echo "✨ All tests completed!"
```

## 🐛 Troubleshooting

### Service ne démarre pas

```bash
# Voir les logs du service
docker-compose logs <service_name>

# Voir les derniers logs
docker-compose logs --tail=50 <service_name>

# Logs en temps réel
docker-compose logs -f <service_name>
```

### Backend ne peut pas se connecter à Vault

```bash
# Vérifier que vault-init a terminé
docker-compose logs vault-init | grep "All secrets"

# Vérifier que Vault est accessible
docker exec healthgraph-backend ping vault

# Tester manuellement
docker exec healthgraph-backend wget -O- http://vault:8200/v1/sys/health
```

### Problème de volumes

```bash
# Supprimer tout et recommencer
docker-compose down -v
docker-compose up -d --build

# Vérifier les permissions
docker exec healthgraph-backend ls -la /app
```

### Ports déjà utilisés

```bash
# Changer les ports dans .env
echo "BACKEND_PORT=8001" >> .env
echo "VAULT_PORT=8201" >> .env

docker-compose up -d
```

## 🔄 Hot Reload (Développement)

Le backend supporte le hot-reload grâce au volume monté :

```yaml
volumes:
  - ./backend:/app          # Code source monté
  - /app/node_modules       # node_modules exclu
```

**Modifier le code:**
```bash
# Éditer un fichier
vim backend/src/api/routes/weather.routes.ts

# Le serveur redémarre automatiquement (si nodemon configuré)
# Voir les logs
docker-compose logs -f backend
```

## 📈 Production

### Différences Production

```yaml
# docker-compose.prod.yml
services:
  vault:
    # ❌ Ne pas utiliser dev mode
    command: server -config=/vault/config/vault.hcl
    volumes:
      - vault-data:/vault/data
      - ./vault-config.hcl:/vault/config/vault.hcl:ro
  
  backend:
    # ❌ Ne pas monter le code source
    # volumes: []  # Pas de volumes
    
    environment:
      NODE_ENV: production
      # Secrets depuis Vault uniquement
```

### Déploiement Production

```bash
# Utiliser le fichier prod
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Ou définir COMPOSE_FILE
export COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml
docker-compose up -d
```

## 📚 Ressources

- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Compose File Reference](https://docs.docker.com/compose/compose-file/)
- [Networking in Compose](https://docs.docker.com/compose/networking/)
- [Volumes in Compose](https://docs.docker.com/compose/compose-file/07-volumes/)

## ✅ Checklist Déploiement

### Développement
- [x] docker-compose.yml configuré
- [x] .env avec clés API de dev
- [x] Volumes montés pour hot-reload
- [x] Vault en mode dev
- [x] Logs visibles

### Production
- [ ] docker-compose.prod.yml créé
- [ ] Vault en mode production avec TLS
- [ ] Secrets gérés via Vault uniquement
- [ ] Volumes persistants pour données
- [ ] Health checks configurés
- [ ] Resource limits définis
- [ ] Backup automatique configuré
- [ ] Monitoring et logs centralisés
- [ ] Reverse proxy (nginx/traefik)
- [ ] HTTPS/TLS configuré
