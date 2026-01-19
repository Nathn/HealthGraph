# Script PowerShell pour tester localement les etapes de la CI/CD

Write-Host "Testing CI/CD Pipeline locally..." -ForegroundColor Cyan
Write-Host ""

# Stage 1: Lint
Write-Host "===== Stage 1: Linting =====" -ForegroundColor Yellow
Write-Host "→ Backend lint..."
Set-Location backend
npm run lint
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Set-Location ..
Write-Host "[OK] Backend lint passed" -ForegroundColor Green

Write-Host "-> Frontend lint..."
Set-Location frontend
npm run lint
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Set-Location ..
Write-Host "[OK] Frontend lint passed" -ForegroundColor Green
Write-Host ""

# Stage 2: Tests
Write-Host "===== Stage 2: Testing =====" -ForegroundColor Yellow
Write-Host "-> Backend tests..."
Set-Location backend
npm run test -- --coverage
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Set-Location ..
Write-Host "[OK] Backend tests passed" -ForegroundColor Green

Write-Host "-> Frontend build test..."
Set-Location frontend
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Set-Location ..
Write-Host "[OK] Frontend build test passed" -ForegroundColor Green
Write-Host ""

# Stage 3: Build
Write-Host "===== Stage 3: Docker Build =====" -ForegroundColor Yellow
Write-Host "-> Building backend Docker image..."
Set-Location backend
docker build -t healthgraph-backend:local .
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Set-Location ..
Write-Host "[OK] Backend Docker image built" -ForegroundColor Green
Write-Host ""

Write-Host "[SUCCESS] All CI/CD stages passed successfully!" -ForegroundColor Green
