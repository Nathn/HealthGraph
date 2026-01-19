# Script de setup initial pour CI/CD
# Installe toutes les dependances necessaires

Write-Host "HealthGraph AI - Setup CI/CD" -ForegroundColor Cyan
Write-Host ""

# Verifier Node.js
Write-Host "Checking Node.js version..." -ForegroundColor Yellow
$nodeVersion = node --version
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Node.js is not installed!" -ForegroundColor Red
    Write-Host "Install Node.js 18+ from https://nodejs.org" -ForegroundColor Yellow
    exit 1
}
Write-Host "[OK] Node.js version: $nodeVersion" -ForegroundColor Green

# Verifier npm
Write-Host "Checking npm version..." -ForegroundColor Yellow
$npmVersion = npm --version
Write-Host "[OK] npm version: $npmVersion" -ForegroundColor Green
Write-Host ""

# Installer les dependances backend
Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
Set-Location backend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Error installing backend dependencies" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Backend dependencies installed" -ForegroundColor Green
Set-Location ..
Write-Host ""

# Installer les dependances frontend
Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location frontend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Error installing frontend dependencies" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Frontend dependencies installed" -ForegroundColor Green
Set-Location ..
Write-Host ""

# Verifier Docker (optionnel)
Write-Host "Checking Docker..." -ForegroundColor Yellow
docker --version 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Docker is available" -ForegroundColor Green
}
else {
    Write-Host "[WARNING] Docker is not installed (optional for local testing)" -ForegroundColor Yellow
}
Write-Host ""

# Resume
Write-Host "[SUCCESS] Setup completed successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Copy .env.example to .env and configure"
Write-Host "  2. Run: .\scripts\test-ci.ps1 to test the CI pipeline locally"
Write-Host "  3. Run: docker compose up -d to start the services"
Write-Host ""
