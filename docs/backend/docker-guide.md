# Guide Docker

> Retour à la [page principale du backend](./README.md).

## 📖 Vue d'ensemble

Le backend est containerisé avec Docker pour faciliter le déploiement et assurer la cohérence entre les environnements.

## 🏗️ Architecture Docker

```
┌─────────────────────────────────────────────┐
│          Docker Compose Stack               │
├─────────────────────────────────────────────┤
│  ┌─────────┐  ┌─────────┐  ┌────────────┐  │
│  │ Backend │  │  Vault  │  │  MongoDB   │  │
│  │ Node.js │  │         │  │            │  │
│  │  :8000  │  │  :8200  │  │   :27017   │  │
│  └────┬────┘  └────┬────┘  └──────┬─────┘  │
│       │            │              │         │
│       └────────────┴──────────────┘         │
│                    │                        │
│              ┌─────┴──────┐                 │
│              │   Redis    │                 │
│              │   :6379    │                 │
│              └────────────┘                 │
└─────────────────────────────────────────────┘
```

## 📄 Dockerfile

**`backend/Dockerfile`**

```dockerfile
# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./
COPY tsconfig.json ./

# Installer les dépendances
RUN npm ci

# Copier le code source
COPY src ./src

# Compiler TypeScript
RUN npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Installer seulement les dépendances de production
COPY package*.json ./
RUN npm ci --only=production

# Copier les fichiers compilés depuis le builder
COPY --from=builder /app/dist ./dist

# Variables d'environnement par défaut
ENV NODE_ENV=production \
    BACKEND_PORT=8000 \
    BACKEND_HOST=0.0.0.0

# Exposer le port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:8000/health || exit 1

# Utilisateur non-root pour la sécurité
USER node

# Démarrer l'application
CMD ["node", "dist/index.js"]
```

## 🔧 Build et Exécution

### Build de l'Image

```bash
# Depuis le dossier backend/
docker build -t healthgraph-backend:latest .

# Avec un tag spécifique
docker build -t healthgraph-backend:1.0.0 .

# Build avec cache désactivé
docker build --no-cache -t healthgraph-backend:latest .
```

### Exécution Standalone

```bash
# Exécution simple
docker run -p 8000:8000 healthgraph-backend:latest

# Avec variables d'environnement
docker run -p 8000:8000 \
  -e OPENWEATHER_API_KEY=your_key \
  -e WAQI_API_KEY=your_key \
  healthgraph-backend:latest

# Avec fichier .env
docker run -p 8000:8000 \
  --env-file .env \
  healthgraph-backend:latest

# Mode interactif (pour debug)
docker run -it -p 8000:8000 \
  healthgraph-backend:latest \
  sh

# Avec volume pour le développement
docker run -p 8000:8000 \
  -v $(pwd)/src:/app/src \
  -v $(pwd)/dist:/app/dist \
  healthgraph-backend:latest
```

### Gestion des Conteneurs

```bash
# Lister les conteneurs en cours
docker ps

# Lister tous les conteneurs (y compris arrêtés)
docker ps -a

# Arrêter un conteneur
docker stop <container_id>

# Supprimer un conteneur
docker rm <container_id>

# Logs d'un conteneur
docker logs healthgraph-backend
docker logs -f healthgraph-backend  # Follow mode

# Entrer dans un conteneur
docker exec -it healthgraph-backend sh

# Inspecter un conteneur
docker inspect healthgraph-backend
```

## 🐳 Docker Compose

Voir [docker-compose-guide.md](./docker-compose-guide.md) pour la stack complète.

### Commandes Rapides

```bash
# Démarrer la stack
docker-compose up -d

# Arrêter la stack
docker-compose down

# Logs du backend uniquement
docker-compose logs backend

# Rebuild et restart
docker-compose up -d --build backend
```

## 🔍 Health Checks

Le Dockerfile inclut un health check automatique :

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:8000/health || exit 1
```

### Vérifier le statut

```bash
# Via Docker
docker inspect --format='{{.State.Health.Status}}' healthgraph-backend

# Via l'API
curl http://localhost:8000/health
```

**Réponse attendue:**
```json
{
  "status": "healthy",
  "timestamp": "2024-10-12T10:30:00.000Z",
  "uptime": 3600.5,
  "environment": "production"
}
```

## 📦 Optimisations

### Multi-stage Build

Le Dockerfile utilise un build en 2 étapes :

1. **Builder stage** : Compile TypeScript avec toutes les devDependencies
2. **Production stage** : Image finale légère avec seulement les dépendances de prod

**Avantages:**
- ✅ Image finale plus petite (~200MB vs ~500MB)
- ✅ Pas de devDependencies en prod
- ✅ Build reproductible

### Layers Caching

Les layers sont optimisés pour maximiser le cache :

```dockerfile
# 1. Copier package.json d'abord (change rarement)
COPY package*.json ./

# 2. Installer les dépendances (layers cachés si package.json inchangé)
RUN npm ci

# 3. Copier le code source (change souvent)
COPY src ./src

# 4. Build (seulement si code changé)
RUN npm run build
```

### Alpine Linux

Utilise `node:20-alpine` pour réduire la taille :

```
node:20          → ~900MB
node:20-alpine   → ~170MB
```

## 🔐 Sécurité

### User Non-Root

```dockerfile
USER node
```

Le conteneur s'exécute avec l'utilisateur `node` (non-root) pour la sécurité.

### Scan de Vulnérabilités

```bash
# Scan avec Docker Scout
docker scout cves healthgraph-backend:latest

# Scan avec Trivy
trivy image healthgraph-backend:latest

# Scan avec Snyk
snyk container test healthgraph-backend:latest
```

### Secrets Management

⚠️ **Ne JAMAIS inclure de secrets dans l'image !**

```dockerfile
# ❌ MAUVAIS
ENV OPENWEATHER_API_KEY=abc123

# ✅ BON - Les secrets viennent de l'environnement
ENV OPENWEATHER_API_KEY=""
```

## 🎯 Environnements

### Développement

```dockerfile
# Dockerfile.dev
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install  # Toutes les dépendances (dev inclus)

COPY . .

ENV NODE_ENV=development

CMD ["npm", "run", "dev"]
```

```bash
docker build -f Dockerfile.dev -t healthgraph-backend:dev .
docker run -p 8000:8000 -v $(pwd)/src:/app/src healthgraph-backend:dev
```

### Production

```dockerfile
# Dockerfile (celui existant)
FROM node:20-alpine AS builder
# ... build steps ...

FROM node:20-alpine
# ... production stage ...
```

```bash
docker build -t healthgraph-backend:prod .
docker run -p 8000:8000 healthgraph-backend:prod
```

## 📊 Monitoring

### Logs

```bash
# Logs en temps réel
docker logs -f healthgraph-backend

# Dernières 100 lignes
docker logs --tail 100 healthgraph-backend

# Logs depuis une date
docker logs --since 2024-10-12T10:00:00 healthgraph-backend
```

### Métriques

```bash
# Stats en temps réel
docker stats healthgraph-backend

# Stats une fois
docker stats --no-stream healthgraph-backend
```

**Output exemple:**
```
CONTAINER ID   NAME                  CPU %     MEM USAGE / LIMIT
abc123         healthgraph-backend   0.50%     120MB / 2GB
```

### Resource Limits

```bash
# Limiter la mémoire
docker run -m 512m healthgraph-backend:latest

# Limiter le CPU
docker run --cpus="1.5" healthgraph-backend:latest
```

## 🐛 Débogage

### Mode Debug

```bash
# Entrer dans le conteneur
docker exec -it healthgraph-backend sh

# Vérifier les fichiers
ls -la /app

# Vérifier les variables d'environnement
env | grep API

# Tester la connexion Vault
wget -O- http://vault:8200/v1/sys/health

# Vérifier les logs Node.js
cat /root/.npm/_logs/*.log
```

### Rebuild Propre

```bash
# Supprimer les conteneurs et volumes
docker-compose down -v

# Supprimer les images
docker rmi healthgraph-backend:latest

# Rebuild complet
docker-compose build --no-cache backend
docker-compose up -d
```

### Network Debug

```bash
# Lister les réseaux
docker network ls

# Inspecter le réseau
docker network inspect healthgraph-network

# Tester la connectivité
docker exec healthgraph-backend ping vault
docker exec healthgraph-backend ping mongodb
```

## 📚 Best Practices

### ✅ À FAIRE

- Utiliser multi-stage builds
- Minimiser le nombre de layers
- Utiliser `.dockerignore`
- Spécifier des versions exactes de Node
- User non-root en production
- Health checks configurés
- Labels pour la documentation
- Scan de vulnérabilités régulier

### ❌ À NE PAS FAIRE

- Copier node_modules dans l'image
- Utiliser `latest` tag en production
- Inclure des secrets dans l'image
- Installer des outils inutiles
- Copier des fichiers temporaires
- Utiliser root user
- Images trop larges (>1GB)

## 📝 .dockerignore

**`backend/.dockerignore`**

```
node_modules
npm-debug.log
dist
coverage
.env
.env.*
*.test.ts
*.spec.ts
tests
.git
.gitignore
README.md
docker-compose.yml
Dockerfile
.dockerignore
```

## 🔧 Troubleshooting

### Problème: "Cannot connect to Vault"

```bash
# Vérifier que Vault est démarré
docker ps | grep vault

# Vérifier le réseau
docker network inspect healthgraph-network

# Tester depuis le backend
docker exec healthgraph-backend ping vault
```

### Problème: "Port 8000 already in use"

```bash
# Trouver le process utilisant le port
lsof -i :8000  # macOS/Linux
netstat -ano | findstr :8000  # Windows

# Changer le port
docker run -p 8001:8000 healthgraph-backend:latest
```

### Problème: "Out of disk space"

```bash
# Nettoyer les images non utilisées
docker image prune -a

# Nettoyer tout (⚠️ attention)
docker system prune -a --volumes
```

## 📖 Références

- [Dockerfile Best Practices](https://docs.docker.com/develop/develop-images/dockerfile_best-practices/)
- [Docker Security](https://docs.docker.com/engine/security/)
- [Node.js Docker Guide](https://nodejs.org/en/docs/guides/nodejs-docker-webapp/)
