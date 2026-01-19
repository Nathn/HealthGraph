# HealthGraph AI

Application d'analyse de données de santé utilisant l'IA et les standards FHIR.

## Infrastructure

### Services disponibles

- **HashiCorp Vault** - Gestion des secrets
  - Port: 8200
  - Mode: Dev
  - Token: dev-token-123

- **Redis** - Cache et sessions
  - Port: 6379

### Démarrage rapide

```bash
# Démarrer tous les services
docker compose up -d

# Vérifier le statut
docker compose ps

# Voir les logs
docker compose logs -f

# Arrêter les services
docker compose down

# Arrêter et supprimer les volumes
docker compose down -v
```

### Accès aux services

- Vault UI: `http://localhost:8200` (token: dev-token-123)
- Redis: `redis://localhost:6379`

## Configuration

### Variables d'environnement

Le projet utilise des variables d'environnement pour la configuration. Un fichier `.env.example` est fourni avec toutes les variables nécessaires.

**Première installation :**

```bash
# Copier le fichier d'exemple
cp .env.example .env

# Éditer le fichier .env avec vos valeurs
# Minimum requis pour démarrer en local : les valeurs par défaut fonctionnent
```

### Variables principales

| Variable | Description | Valeur par défaut |
|----------|-------------|-------------------|
| `NODE_ENV` | Environnement d'exécution | `development` |
| `BACKEND_PORT` | Port du serveur backend | `8000` |
| `MONGODB_URI` | URI de connexion MongoDB | `mongodb://admin:admin123@localhost:27017/healthgraph-dev` |
| `VAULT_ADDR` | Adresse du serveur Vault | `http://localhost:8200` |
| `VAULT_TOKEN` | Token d'accès Vault (dev) | `dev-token-123` |
| `NEXT_PUBLIC_API_URL` | URL de l'API pour le frontend | `http://localhost:8000` |

⚠️ **Important :** En production, modifiez tous les secrets par défaut !

Voir `.env.example` pour la liste complète des variables.

## Développement

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

L'application frontend sera accessible sur `http://localhost:3000`
