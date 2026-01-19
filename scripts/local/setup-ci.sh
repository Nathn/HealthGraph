#!/bin/bash
# Script de setup initial pour CI/CD
# Installe toutes les dépendances nécessaires

set -e

echo "🚀 HealthGraph AI - Setup CI/CD"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Vérifier Node.js
echo -e "${YELLOW}Checking Node.js version...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js n'est pas installé!${NC}"
    echo -e "${YELLOW}Installez Node.js 18+ depuis https://nodejs.org${NC}"
    exit 1
fi
NODE_VERSION=$(node --version)
echo -e "${GREEN}✓ Node.js version: $NODE_VERSION${NC}"

# Vérifier npm
echo -e "${YELLOW}Checking npm version...${NC}"
NPM_VERSION=$(npm --version)
echo -e "${GREEN}✓ npm version: $NPM_VERSION${NC}"
echo ""

# Installer les dépendances backend
echo -e "${YELLOW}📦 Installing backend dependencies...${NC}"
cd backend
npm install
cd ..
echo -e "${GREEN}✓ Backend dependencies installed${NC}"
echo ""

# Installer les dépendances frontend
echo -e "${YELLOW}📦 Installing frontend dependencies...${NC}"
cd frontend
npm install
cd ..
echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
echo ""

# Vérifier Docker (optionnel)
echo -e "${YELLOW}Checking Docker...${NC}"
if command -v docker &> /dev/null; then
    DOCKER_VERSION=$(docker --version)
    echo -e "${GREEN}✓ Docker is available: $DOCKER_VERSION${NC}"
else
    echo -e "${YELLOW}⚠️  Docker n'est pas installé (optionnel pour tests locaux)${NC}"
fi
echo ""

# Résumé
echo -e "${GREEN}✅ Setup completed successfully!${NC}"
echo ""
echo -e "${CYAN}Next steps:${NC}"
echo "  1. Copy .env.example to .env and configure"
echo "  2. Run: ./scripts/test-ci.sh to test the CI pipeline locally"
echo "  3. Run: docker compose up -d to start the services"
echo ""
