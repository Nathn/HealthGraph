#!/bin/bash

# Script d'initialisation automatique de Vault pour Docker Compose
# Ce script attend que Vault soit pret et initialise tous les secrets necessaires

set -e

MAX_RETRIES=30
RETRY_INTERVAL=2

# Charger les variables d'environnement depuis .env si disponible
if [ -f ".env" ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Variables avec valeurs par defaut
VAULT_TOKEN=${VAULT_TOKEN:-dev-token-123}
MONGODB_URI=${MONGODB_URI:-mongodb://admin:admin123@mongodb:27017/healthgraph-dev}
MONGODB_USERNAME=${MONGODB_USERNAME:-admin}
MONGODB_PASSWORD=${MONGODB_PASSWORD:-admin123}
MONGODB_DATABASE=${MONGODB_DATABASE:-healthgraph-dev}
REDIS_HOST=${REDIS_HOST:-redis}
REDIS_PORT=${REDIS_PORT:-6379}

# API Keys
OPENWEATHER_API_KEY=${OPENWEATHER_API_KEY:-YOUR_OPENWEATHER_API_KEY}
WAQI_API_KEY=${WAQI_API_KEY:-YOUR_WAQI_API_KEY}
OPENAQ_API_KEY=${OPENAQ_API_KEY:-YOUR_OPENAQ_API_KEY}

# FHIR
FHIR_SERVER_URL=${FHIR_SERVER_URL:-http://localhost:8080/fhir}
FHIR_CLIENT_ID=${FHIR_CLIENT_ID:-healthgraph-client}
FHIR_CLIENT_SECRET=${FHIR_CLIENT_SECRET:-change_me_in_production}

# Security
JWT_SECRET=${JWT_SECRET:-change_me_in_production}
SESSION_SECRET=${SESSION_SECRET:-change_me_in_production}

echo "[VAULT-INIT] Demarrage de l'initialisation automatique de Vault..."

# Fonction pour executer des commandes Vault dans le conteneur
vault_exec() {
    docker exec healthgraph-vault sh -c "VAULT_TOKEN=$VAULT_TOKEN VAULT_ADDR=http://localhost:8200 $1" 2>&1
}

# Attendre que Vault soit pret
echo "[VAULT-INIT] Attente du demarrage de Vault..."
retry_count=0
vault_ready=false

while [ $retry_count -lt $MAX_RETRIES ] && [ "$vault_ready" = false ]; do
    retry_count=$((retry_count + 1))
    echo "[VAULT-INIT] Tentative $retry_count/$MAX_RETRIES..."
    
    if vault_exec "vault status" > /dev/null 2>&1; then
        vault_ready=true
        echo "[VAULT-INIT] Vault est pret!"
    else
        sleep $RETRY_INTERVAL
    fi
done

if [ "$vault_ready" = false ]; then
    echo "[VAULT-INIT] ERREUR: Vault n'est pas disponible apres $MAX_RETRIES tentatives"
    exit 1
fi

# Activer le secrets engine KV v2
echo "[VAULT-INIT] Configuration du secrets engine KV v2..."
output=$(vault_exec "vault secrets enable -version=2 -path=secret kv 2>&1" || true)

if echo "$output" | grep -q "path is already in use"; then
    echo "[VAULT-INIT] Secret engine deja active"
else
    echo "[VAULT-INIT] Secret engine active avec succes"
fi

# Creer les secrets pour les API keys
echo "[VAULT-INIT] Creation des secrets API keys..."
if vault_exec "vault kv put secret/healthgraph/api-keys openweather='$OPENWEATHER_API_KEY' waqi='$WAQI_API_KEY' openaq='$OPENAQ_API_KEY'" > /dev/null 2>&1; then
    echo "[VAULT-INIT] Secrets API keys crees avec succes"
else
    echo "[VAULT-INIT] ERREUR lors de la creation des secrets API keys"
fi

# Creer les secrets pour la base de donnees
echo "[VAULT-INIT] Creation des secrets Database..."
if vault_exec "vault kv put secret/healthgraph/database mongodb_uri='$MONGODB_URI' mongodb_username='$MONGODB_USERNAME' mongodb_password='$MONGODB_PASSWORD' mongodb_database='$MONGODB_DATABASE' redis_host='$REDIS_HOST' redis_port='$REDIS_PORT'" > /dev/null 2>&1; then
    echo "[VAULT-INIT] Secrets Database crees avec succes"
else
    echo "[VAULT-INIT] ERREUR lors de la creation des secrets Database"
fi

# Creer les secrets pour la securite
echo "[VAULT-INIT] Creation des secrets Security..."
if vault_exec "vault kv put secret/healthgraph/security jwt_secret='$JWT_SECRET' session_secret='$SESSION_SECRET'" > /dev/null 2>&1; then
    echo "[VAULT-INIT] Secrets Security crees avec succes"
else
    echo "[VAULT-INIT] ERREUR lors de la creation des secrets Security"
fi

# Creer les secrets pour FHIR
echo "[VAULT-INIT] Creation des secrets FHIR..."
if vault_exec "vault kv put secret/healthgraph/fhir server_url='$FHIR_SERVER_URL' client_id='$FHIR_CLIENT_ID' client_secret='$FHIR_CLIENT_SECRET'" > /dev/null 2>&1; then
    echo "[VAULT-INIT] Secrets FHIR crees avec succes"
else
    echo "[VAULT-INIT] ERREUR lors de la creation des secrets FHIR"
fi

# Verification finale
echo ""
echo "========================================"
echo "[VAULT-INIT] Initialisation terminee!"
echo "========================================"
echo "Vault UI: http://localhost:8200"
echo "Token: $VAULT_TOKEN"
echo ""
echo "Secrets crees:"
echo "  - healthgraph/api-keys (OpenWeather, WAQI, OpenAQ)"
echo "  - healthgraph/database (MongoDB, Redis)"
echo "  - healthgraph/security (JWT, Session)"
echo "  - healthgraph/fhir (FHIR Server)"
echo ""
if [ "$OPENWEATHER_API_KEY" = "YOUR_OPENWEATHER_API_KEY" ]; then
    echo "ATTENTION: Les API keys utilisent des valeurs par defaut!"
    echo "Mettez a jour vos API keys dans le fichier .env et relancez l'initialisation"
else
    echo "API keys chargees depuis le fichier .env"
fi
echo ""

exit 0
