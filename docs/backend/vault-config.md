# Configuration HashiCorp Vault

> Retour à la [page principale du backend](./README.md).

## 📖 Vue d'ensemble

Le backend utilise HashiCorp Vault pour gérer de manière sécurisée tous les secrets et clés API. Vault est démarré automatiquement via Docker Compose et initialisé avec les secrets nécessaires.

## 🏗️ Architecture

```
┌─────────────┐      ┌──────────┐      ┌─────────────┐
│   Backend   │ ───> │  Vault   │ ───> │   Secrets   │
│  Container  │      │  Server  │      │   Storage   │
└─────────────┘      └──────────┘      └─────────────┘
       │                    │
       │                    │
       └────────────────────┘
         Connexion HTTP
      Token: dev-token-123
```

## 🔐 Secrets Stockés

### Structure des secrets dans Vault

```
secret/
└── healthgraph/
    ├── api-keys        # Clés API externes
    ├── database        # Credentials MongoDB
    └── security        # Secrets de sécurité
```

### Détail des secrets

#### `healthgraph/api-keys`
```json
{
  "openweather_api_key": "your_openweather_key",
  "waqi_api_key": "your_waqi_key",
  "openaq_api_key": "not_required"
}
```

#### `healthgraph/database`
```json
{
  "mongodb_uri": "mongodb://admin:password@mongodb:27017/healthgraph-dev",
  "mongodb_username": "admin",
  "mongodb_password": "password123",
  "mongodb_database": "healthgraph-dev",
  "redis_uri": "redis://redis:6379"
}
```

#### `healthgraph/security`
```json
{
  "jwt_secret": "your-jwt-secret-key",
  "session_secret": "your-session-secret-key"
}
```

## 🚀 Initialisation

### Automatique (avec Docker Compose)

Le script `init-vault.sh` est exécuté automatiquement lors du `docker-compose up` :

```bash
docker-compose up -d
```

Le conteneur `vault-init` :
1. Attend que Vault soit prêt
2. Configure le moteur de secrets KV v2
3. Crée tous les secrets nécessaires
4. Se termine automatiquement

### Manuelle (développement local)

Si vous voulez initialiser Vault manuellement :

```bash
# 1. Démarrer Vault en mode dev
docker run -d \
  --name vault-dev \
  -p 8200:8200 \
  -e VAULT_DEV_ROOT_TOKEN_ID=dev-token-123 \
  hashicorp/vault:latest

# 2. Exécuter le script d'init
export VAULT_ADDR=http://localhost:8200
export VAULT_TOKEN=dev-token-123
./scripts/init-vault.sh
```

## 💻 Utilisation dans le Code

### Client Vault

Le fichier `src/config/vault.ts` expose un client Vault :

```typescript
import { initializeVault } from './config/vault';

// Au démarrage du serveur
async function startServer() {
  // Initialise Vault et charge les secrets
  await initializeVault();
  
  // Les secrets sont maintenant dans process.env
  console.log('API Key:', process.env.OPENWEATHER_API_KEY);
  
  // Démarrer le serveur...
}
```

### Méthodes Disponibles

```typescript
class VaultClient {
  // Vérifier la santé de Vault
  async healthCheck(): Promise<boolean>
  
  // Récupérer un secret
  async getSecret(path: string): Promise<VaultSecret | null>
  
  // Écrire un secret
  async writeSecret(path: string, data: VaultSecret): Promise<boolean>
  
  // Récupérer tous les secrets d'application
  async getAllAppSecrets(): Promise<{
    apiKeys?: VaultSecret;
    database?: VaultSecret;
    security?: VaultSecret;
  }>
  
  // Charger les secrets dans process.env
  async loadSecretsIntoEnv(): Promise<boolean>
}
```

### Exemple d'utilisation avancée

```typescript
import VaultClient from './config/vault';

const vault = new VaultClient({
  address: 'http://localhost:8200',
  token: 'dev-token-123'
});

// Vérifier la connexion
const isHealthy = await vault.healthCheck();

// Récupérer les clés API
const apiKeys = await vault.getSecret('healthgraph/api-keys');
console.log(apiKeys.openweather_api_key);

// Écrire un nouveau secret
await vault.writeSecret('healthgraph/custom', {
  my_secret: 'secret_value'
});
```

## 🔧 Configuration

### Variables d'environnement

```env
# Adresse du serveur Vault
VAULT_ADDR=http://vault:8200

# Token d'accès (dev uniquement!)
VAULT_TOKEN=dev-token-123
```

### En production

⚠️ **IMPORTANT** : En production, ne PAS utiliser le mode dev de Vault !

1. **Utiliser un vrai cluster Vault** avec stockage persistant
2. **Activer l'authentification** (AppRole, Kubernetes, etc.)
3. **Utiliser des tokens** avec permissions limitées
4. **Activer le chiffrement** en transit (TLS)
5. **Configurer l'audit** logging

Exemple de configuration production :

```hcl
# vault-config.hcl
storage "consul" {
  address = "consul:8500"
  path    = "vault/"
}

listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_cert_file = "/vault/certs/vault.crt"
  tls_key_file  = "/vault/certs/vault.key"
}

api_addr = "https://vault.production.com:8200"
ui = true
```

## 🐛 Dépannage

### Erreur : "Vault is not accessible"

```bash
# Vérifier que Vault est démarré
docker ps | grep vault

# Vérifier les logs
docker logs healthgraph-vault

# Tester la connexion
curl http://localhost:8200/v1/sys/health
```

### Erreur : "Vault secrets not found"

Le script d'init n'a pas été exécuté. Relancez :

```bash
docker-compose restart vault-init
docker logs -f healthgraph-vault-init
```

### Erreur : "Permission denied"

Le token n'a pas les bonnes permissions. En mode dev, utilisez `dev-token-123`.

### Réinitialiser Vault

```bash
# Arrêter et supprimer les conteneurs
docker-compose down

# Supprimer les volumes (⚠️ efface les données!)
docker volume rm healthgraph_vault_data

# Redémarrer
docker-compose up -d
```

## 📚 Ressources

- [Documentation officielle Vault](https://developer.hashicorp.com/vault)
- [API Vault KV v2](https://developer.hashicorp.com/vault/api-docs/secret/kv/kv-v2)
- [Bonnes pratiques de sécurité](https://developer.hashicorp.com/vault/docs/internals/security)

## ✅ Checklist de Sécurité

Pour la production :

- [ ] Mode dev désactivé
- [ ] TLS/HTTPS activé
- [ ] Authentification forte (AppRole, OIDC, etc.)
- [ ] Audit logging configuré
- [ ] Tokens avec permissions minimales
- [ ] Rotation des secrets planifiée
- [ ] Backup du stockage Vault
- [ ] Monitoring et alertes
- [ ] Politique de renouvellement des tokens
- [ ] Documentation des procédures d'urgence
