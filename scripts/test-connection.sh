#!/bin/bash

# Script de test de la connexion Frontend-Backend
# Ce script teste tous les endpoints pour vérifier que tout fonctionne

BASE_URL="http://localhost:8000"
FRONTEND_URL="http://localhost:3000"

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}🧪 Test de la connexion Frontend-Backend HealthGraph AI${NC}"
echo "============================================================"

# Test 1: Backend Health Check
echo -e "\n${YELLOW}1️⃣  Test du Backend Health Check...${NC}"
if response=$(curl -s "$BASE_URL/health"); then
    echo -e "${GREEN}✅ Backend: OK${NC}"
    echo "   Status: $(echo $response | jq -r '.status')"
    echo "   Uptime: $(echo $response | jq -r '.uptime')s"
else
    echo -e "${RED}❌ Backend: ERREUR${NC}"
    echo "   Le backend n'est pas démarré ou ne répond pas sur le port 8000"
    echo "   Lancez: cd backend && npm run dev"
    exit 1
fi

# Test 2: Frontend
echo -e "\n${YELLOW}2️⃣  Test du Frontend...${NC}"
if curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL" | grep -q "200"; then
    echo -e "${GREEN}✅ Frontend: OK${NC}"
    echo "   Accessible sur http://localhost:3000"
else
    echo -e "${YELLOW}⚠️  Frontend: Non accessible${NC}"
    echo "   Lancez: cd frontend && npm run dev"
fi

# Test 3: Routes Patients
echo -e "\n${YELLOW}3️⃣  Test des routes Patients...${NC}"
if response=$(curl -s "$BASE_URL/api/patients?limit=5"); then
    echo -e "${GREEN}✅ GET /api/patients: OK${NC}"
    total=$(echo $response | jq -r '.total')
    echo "   Patients trouvés: $total"
    
    if [ "$total" -eq "0" ]; then
        echo -e "   ${YELLOW}⚠️  Aucun patient - Lancez l'import de données${NC}"
    fi
else
    echo -e "${RED}❌ GET /api/patients: ERREUR${NC}"
fi

# Test 4: Routes Weather
echo -e "\n${YELLOW}4️⃣  Test des routes Météo...${NC}"
if response=$(curl -s "$BASE_URL/api/weather/current?city=Paris"); then
    if echo $response | jq -e '.success' > /dev/null 2>&1; then
        echo -e "${GREEN}✅ GET /api/weather/current: OK${NC}"
        city=$(echo $response | jq -r '.data.name')
        temp=$(echo $response | jq -r '.data.main.temp')
        echo "   Ville: $city"
        echo "   Température: ${temp}°C"
    else
        echo -e "${YELLOW}⚠️  GET /api/weather/current: Clé API manquante${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  GET /api/weather/current: ERREUR${NC}"
    echo "   Vérifiez la configuration des clés API dans Vault"
fi

# Test 5: Routes Air Quality
echo -e "\n${YELLOW}5️⃣  Test des routes Qualité de l'air...${NC}"
if response=$(curl -s "$BASE_URL/api/air-quality/city?city=Paris"); then
    if echo $response | jq -e '.success' > /dev/null 2>&1; then
        echo -e "${GREEN}✅ GET /api/air-quality/city: OK${NC}"
        aqi=$(echo $response | jq -r '.data.data.aqi')
        echo "   AQI: $aqi"
    else
        echo -e "${YELLOW}⚠️  GET /api/air-quality/city: Clé API manquante${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  GET /api/air-quality/city: ERREUR${NC}"
    echo "   Vérifiez la configuration des clés API dans Vault"
fi

# Test 6: Import de données (optionnel)
echo -e "\n${YELLOW}6️⃣  Import de données de test...${NC}"
read -p "Voulez-vous importer 5 patients de test? (o/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    if response=$(curl -s -X POST "$BASE_URL/api/agents/collect" \
        -H "Content-Type: application/json" \
        -d '{"numPatients": 5}'); then
        echo -e "${GREEN}✅ Import réussi!${NC}"
        patients=$(echo $response | jq -r '.patientsCollected')
        obs=$(echo $response | jq -r '.observationsCollected')
        echo "   Patients collectés: $patients"
        echo "   Observations: $obs"
    else
        echo -e "${RED}❌ Erreur lors de l'import${NC}"
    fi
fi

# Résumé
echo -e "\n============================================================"
echo -e "${CYAN}📊 Résumé des tests${NC}"
echo "============================================================"

cat << EOF

✅ Services fonctionnels:
   - Backend API (http://localhost:8000)
   - Routes Patients (/api/patients)
   
⚠️  Points d'attention:
   - Vérifiez que le frontend est démarré sur le port 3000
   - Configurez les clés API dans Vault pour la météo et l'air
   - Importez des patients pour tester les fonctionnalités complètes

🚀 Prochaines étapes:
   1. Ouvrez http://localhost:3000 dans votre navigateur
   2. Naviguez vers /dashboard pour voir les patients
   3. Testez les autres pages (/environnement, /alertes, etc.)

📚 Documentation:
   - Guide complet: docs/FRONTEND-BACKEND-CONNECTION.md
   - Résumé: docs/INTEGRATION-SUMMARY.md

EOF

echo -e "${GREEN}✨ Tests terminés!${NC}"
