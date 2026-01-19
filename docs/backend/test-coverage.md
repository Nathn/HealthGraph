# Couverture de Tests - État Actuel

> Retour à la [page principale du backend](./README.md).

## 📊 Vue d'ensemble

Rapport de couverture généré le : **12 octobre 2024**

```
Test Suites: 9 passed, 9 total
Tests:       124 passed, 124 total
Time:        ~4s
```

## 📈 Statistiques Globales

| Métrique | Couverture | Objectif | Statut |
|----------|-----------|----------|--------|
| **Statements** | 65.17% | 70% | 🟡 Proche |
| **Branches** | 44.06% | 60% | 🔴 À améliorer |
| **Functions** | 79.36% | 80% | 🟢 Proche |
| **Lines** | 65.03% | 70% | 🟡 Proche |

## 📁 Couverture par Module

### 🏆 Routes API - 89.17%

Excellente couverture des routes !

| Fichier | Statements | Branches | Functions | Lines |
|---------|-----------|----------|-----------|-------|
| **air-quality.routes.ts** | 98.3% | 76.92% | 100% | 98.3% |
| **openaq.routes.ts** | 100% | 80.55% | 100% | 100% |
| **weather.routes.ts** | 80.35% | 60.71% | 100% | 80.35% |
| **index.ts** | 0% | 100% | 100% | 0% |

**✅ Points forts:**
- Tous les endpoints principaux testés
- Validation des paramètres complète
- Gestion d'erreurs couverte

**⚠️ À améliorer:**
- weather.routes.ts : Branches conditionnelles (60%)
- index.ts : Simple aggregateur, peut rester non testé

---

### 🌍 Services Environnement - 71.57%

Bonne couverture des services API.

| Fichier | Statements | Branches | Functions | Lines | Lignes non couvertes |
|---------|-----------|----------|-----------|-------|---------------------|
| **openaq.service.ts** | 66% | 56% | 72.72% | 66% | 129,135,159,185,208-332 |
| **openweather.service.ts** | 75.67% | 45.83% | 100% | 75.67% | 60-63,80-83,99-102 |
| **waqi.service.ts** | 75.92% | 45.65% | 100% | 73.46% | 40,58,63-66,84,89-115 |
| **index.ts** | 100% | 100% | 66.66% | 100% | - |

**✅ Points forts:**
- Toutes les fonctions principales testées
- Happy paths couverts
- Méthodes statiques testées (calculateAQI, getAQICategory)

**⚠️ À améliorer:**
- Branches conditionnelles (~45-56%)
- Gestion d'erreurs HTTP spécifiques
- Edge cases (timeouts, réponses malformées)

**Lignes non couvertes:**
```typescript
// openweather.service.ts
Lines 60-63:  Error handling dans getCurrentWeather
Lines 80-83:  Error handling dans getForecast
Lines 99-102: Error handling dans getForecastByCoords

// waqi.service.ts
Lines 63-66:  Error handling détaillé
Lines 89-92:  Error handling dans searchStations
Lines 112-115: Error handling dans getStationById

// openaq.service.ts
Lines 208-253: Méthodes getLocation et helpers
Lines 267-285: Méthode searchLocations
Lines 306-332: Méthodes getCountries et getParameters
```

---

### ✅ Helpers - 100%

Couverture parfaite !

| Fichier | Coverage |
|---------|----------|
| **test-helpers.ts** | 100% |

**24 tests couvrant:**
- Mock data generators
- Validation helpers
- Mock request/response objects
- Delay utilities
- Data integration

---

### 🔐 Config - 0%

Module Vault non testé.

| Fichier | Coverage | Raison |
|---------|----------|--------|
| **vault.ts** | 0% | Tests manuels uniquement |

**Recommandations:**
- Créer des tests d'intégration pour Vault
- Mocker le client Vault pour tests unitaires
- Tester loadSecretsIntoEnv()
- Tester gestion d'erreurs (secrets manquants)

---

## 🎯 Objectifs de Couverture

### Court terme (Sprint actuel)

| Module | Actuel | Objectif | Actions |
|--------|--------|----------|---------|
| Routes | 89% | 90% | ✅ Atteint presque |
| Services | 71% | 75% | +8 tests d'erreurs |
| Global | 65% | 70% | Vault + edge cases |

### Moyen terme (2-3 sprints)

| Module | Objectif | Actions nécessaires |
|--------|----------|---------------------|
| Services | 85% | Tests d'erreurs HTTP, timeouts, retry logic |
| Vault | 60% | Tests unitaires + intégration |
| Global | 75% | Couverture complète des branches |

## 📝 Tests Manquants Prioritaires

### 1. Gestion d'Erreurs HTTP (Services)

```typescript
// À ajouter dans chaque service
describe('HTTP Error Handling', () => {
  it('devrait gérer les 404', async () => {
    mockAxiosInstance.get.mockRejectedValue({
      isAxiosError: true,
      response: { status: 404, data: { message: 'Not found' }}
    });
    
    await expect(service.getCurrentWeather('Invalid'))
      .rejects.toThrow('Not found');
  });
  
  it('devrait gérer les 401', async () => {
    // Test clé API invalide
  });
  
  it('devrait gérer les timeouts', async () => {
    // Test timeout réseau
  });
});
```

**Impact:** +10% couverture branches

---

### 2. Edge Cases (Services)

```typescript
describe('Edge Cases', () => {
  it('devrait gérer une réponse vide', async () => {
    mockAxiosInstance.get.mockResolvedValue({ data: null });
    // ...
  });
  
  it('devrait gérer des coordonnées limites', async () => {
    await service.getByCoords(90, 180);  // Max
    await service.getByCoords(-90, -180); // Min
  });
  
  it('devrait gérer des caractères spéciaux', async () => {
    await service.getWeather('Aix-en-Provence');
  });
});
```

**Impact:** +5% couverture statements

---

### 3. Tests Vault (Config)

```typescript
describe('VaultClient', () => {
  describe('loadSecretsIntoEnv', () => {
    it('devrait charger les secrets dans process.env', async () => {
      const vault = new VaultClient(config);
      await vault.loadSecretsIntoEnv();
      
      expect(process.env.OPENWEATHER_API_KEY).toBeDefined();
    });
    
    it('devrait throw si secrets manquants', async () => {
      // Mock secrets incomplets
      await expect(vault.loadSecretsIntoEnv())
        .rejects.toThrow('Missing required secrets');
    });
  });
});
```

**Impact:** +15% couverture globale

---

### 4. Tests d'Intégration E2E

```typescript
describe('E2E Tests', () => {
  it('devrait récupérer météo ET qualité air', async () => {
    const [weather, air] = await Promise.all([
      request(app).get('/api/weather/current?city=Paris'),
      request(app).get('/api/air-quality/city?city=Paris')
    ]);
    
    expect(weather.status).toBe(200);
    expect(air.status).toBe(200);
    expect(weather.body.name).toBe('Paris');
    expect(air.body.data.city.name).toContain('Paris');
  });
});
```

**Impact:** +5% couverture intégration

---

## 🔍 Analyse des Branches Non Couvertes

### Services - 45% branches

**Causes principales:**
1. **Conditions d'erreur** non testées
   ```typescript
   if (error.response?.status === 404) { // ❌ Non testé
     throw new Error('Not found');
   }
   ```

2. **Paramètres optionnels** non testés
   ```typescript
   const query = country ? `${city},${country}` : city; // ❌ Branch 'sans country' non testée
   ```

3. **Fallbacks** non testés
   ```typescript
   const value = data.value || defaultValue; // ❌ Branch 'avec defaultValue' non testée
   ```

**Solution:** Ajouter des tests pour chaque branche conditionnelle.

---

### Routes - 73% branches

**Causes principales:**
1. **Validation multiple** partiellement testée
2. **Paramètres optionnels** (country, radius, limit)
3. **Error handlers** génériques

**Solution:** Tester toutes les combinaisons de paramètres.

---

## 📊 Progression Historique

| Date | Coverage | Tests | Changements |
|------|----------|-------|-------------|
| 05 Oct 2024 | 48% | 91 | Tests routes initiaux |
| 12 Oct 2024 | 65% | 124 | +33 tests services |
| Objectif | 75% | 150+ | +Tests Vault, edge cases, errors |

**Gain:** +17% en 1 semaine 🚀

---

## 🎯 Plan d'Action

### Sprint Actuel (Cette semaine)

- [ ] Ajouter 8 tests d'erreurs HTTP (services)
- [ ] Ajouter 5 tests edge cases
- [ ] Atteindre 70% couverture globale

**Effort estimé:** 4-6 heures

### Sprint Prochain

- [ ] Tests Vault (10+ tests)
- [ ] Tests d'intégration E2E (5+ tests)
- [ ] Atteindre 75% couverture globale

**Effort estimé:** 8 heures

### Long Terme

- [ ] 85% couverture services
- [ ] 90% couverture routes
- [ ] 70% couverture config
- [ ] 80% couverture globale

---

## 🧪 Commandes Utiles

```bash
# Générer le rapport
npm test -- --coverage

# Rapport HTML
npm test -- --coverage --coverageDirectory=coverage
open coverage/lcov-report/index.html

# Coverage d'un module spécifique
npm test services -- --coverage

# Voir les lignes non couvertes
npm test -- --coverage --verbose

# Watch mode avec couverture
npm test -- --coverage --watch
```

---

## 📚 Ressources

- [Jest Coverage](https://jestjs.io/docs/configuration#coveragethreshold)
- [Istanbul Coverage](https://istanbul.js.org/)
- [Testing Best Practices](https://testingjavascript.com/)

---

## ✅ Définition de "Bien Testé"

Un module est considéré bien testé si :

- ✅ Statements: > 80%
- ✅ Branches: > 70%
- ✅ Functions: > 90%
- ✅ Lines: > 80%

**État actuel:**
- ✅ Functions: 79% (proche!)
- ⚠️ Statements: 65%
- ⚠️ Lines: 65%
- ❌ Branches: 44%

**Prochain jalon: 70% global** 🎯
