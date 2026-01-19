#!/bin/bash
# Script pour tester localement les étapes de la CI/CD

set -e

echo "🔍 Testing CI/CD Pipeline locally..."
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Stage 1: Lint
echo -e "${YELLOW}📋 Stage 1: Linting${NC}"
echo "→ Backend lint..."
cd backend
npm run lint
cd ..
echo -e "${GREEN}✓ Backend lint passed${NC}"

echo "→ Frontend lint..."
cd frontend
npm run lint
cd ..
echo -e "${GREEN}✓ Frontend lint passed${NC}"
echo ""

# Stage 2: Tests
echo -e "${YELLOW}🧪 Stage 2: Testing${NC}"
echo "→ Backend tests..."
cd backend
npm run test -- --coverage
cd ..
echo -e "${GREEN}✓ Backend tests passed${NC}"

echo "→ Frontend build test..."
cd frontend
npm run build
cd ..
echo -e "${GREEN}✓ Frontend build test passed${NC}"
echo ""

# Stage 3: Build
echo -e "${YELLOW}🐳 Stage 3: Docker Build${NC}"
echo "→ Building backend Docker image..."
cd backend
docker build -t healthgraph-backend:local .
cd ..
echo -e "${GREEN}✓ Backend Docker image built${NC}"
echo ""

echo -e "${GREEN}🎉 All CI/CD stages passed successfully!${NC}"
