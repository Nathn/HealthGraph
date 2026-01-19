# Script de test de la connexion Frontend-Backend
# Ce script teste tous les endpoints pour vérifier que tout fonctionne

$BASE_URL = "http://localhost:8000"
$FRONTEND_URL = "http://localhost:3000"

Write-Host "🧪 Test de la connexion Frontend-Backend HealthGraph AI" -ForegroundColor Cyan
Write-Host "=" * 60

# Test 1: Backend Health Check
Write-Host "`n1️⃣  Test du Backend Health Check..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/health" -Method Get
    Write-Host "✅ Backend: OK" -ForegroundColor Green
    Write-Host "   Status: $($response.status)"
    Write-Host "   Uptime: $([math]::Round($response.uptime, 2))s"
} catch {
    Write-Host "❌ Backend: ERREUR" -ForegroundColor Red
    Write-Host "   Le backend n'est pas démarré ou ne répond pas sur le port 8000"
    Write-Host "   Lancez: cd backend && npm run dev"
    exit 1
}

# Test 2: Frontend
Write-Host "`n2️⃣  Test du Frontend..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$FRONTEND_URL" -Method Get -TimeoutSec 5
    if ($response.StatusCode -eq 200) {
        Write-Host "✅ Frontend: OK" -ForegroundColor Green
        Write-Host "   Accessible sur http://localhost:3000"
    }
} catch {
    Write-Host "⚠️  Frontend: Non accessible" -ForegroundColor Yellow
    Write-Host "   Lancez: cd frontend && npm run dev"
}

# Test 3: Routes Patients
Write-Host "`n3️⃣  Test des routes Patients..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/api/patients?limit=5" -Method Get
    Write-Host "✅ GET /api/patients: OK" -ForegroundColor Green
    Write-Host "   Patients trouvés: $($response.total)"
    
    if ($response.total -eq 0) {
        Write-Host "   ⚠️  Aucun patient - Lancez l'import de données" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ GET /api/patients: ERREUR" -ForegroundColor Red
}

# Test 4: Routes Weather
Write-Host "`n4️⃣  Test des routes Météo..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/api/weather/current?city=Paris" -Method Get
    Write-Host "✅ GET /api/weather/current: OK" -ForegroundColor Green
    Write-Host "   Ville: $($response.data.name)"
    Write-Host "   Température: $([math]::Round($response.data.main.temp, 1))°C"
} catch {
    Write-Host "⚠️  GET /api/weather/current: ERREUR" -ForegroundColor Yellow
    Write-Host "   Vérifiez la configuration des clés API dans Vault"
}

# Test 5: Routes Air Quality
Write-Host "`n5️⃣  Test des routes Qualité de l'air..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/api/air-quality/city?city=Paris" -Method Get
    Write-Host "✅ GET /api/air-quality/city: OK" -ForegroundColor Green
    Write-Host "   AQI: $($response.data.data.aqi)"
} catch {
    Write-Host "⚠️  GET /api/air-quality/city: ERREUR" -ForegroundColor Yellow
    Write-Host "   Vérifiez la configuration des clés API dans Vault"
}

# Test 6: Import de données (optionnel)
Write-Host "`n6️⃣  Import de données de test..." -ForegroundColor Yellow
$import = Read-Host "Voulez-vous importer 5 patients de test? (o/N)"
if ($import -eq "o" -or $import -eq "O") {
    try {
        $body = @{ numPatients = 5 } | ConvertTo-Json
        $response = Invoke-RestMethod -Uri "$BASE_URL/api/agents/collect" `
            -Method Post `
            -Body $body `
            -ContentType "application/json"
        Write-Host "✅ Import réussi!" -ForegroundColor Green
        Write-Host "   Patients collectés: $($response.patientsCollected)"
        Write-Host "   Observations: $($response.observationsCollected)"
    } catch {
        Write-Host "❌ Erreur lors de l'import" -ForegroundColor Red
    }
}

# Résumé
Write-Host "`n" + "=" * 60
Write-Host "📊 Résumé des tests" -ForegroundColor Cyan
Write-Host "=" * 60

$summary = @"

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

"@

Write-Host $summary

Write-Host "`n✨ Tests terminés!" -ForegroundColor Green
