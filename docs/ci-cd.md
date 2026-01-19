# Pipeline CI/CD GitLab

Pipeline CI/CD complète pour HealthGraph AI avec backend Node.js et frontend Next.js.

## 🚀 Aperçu rapide

La pipeline CI/CD est composée de 3 stages :

1. **Lint** - Vérification du code (ESLint) pour backend et frontend
2. **Test** - Tests unitaires backend + build test frontend
3. **Build** - Construction des images Docker (backend + frontend)

## Statut de la pipeline

Badges à ajouter dans le README principal (à venir)

## Structure

```
.gitlab-ci.yml          # Configuration de la pipeline
scripts/
  ├── test-ci.sh        # Script de test local (Bash)
  └── test-ci.ps1       # Script de test local (PowerShell)
```

## Exécution locale

Vous pouvez tester les étapes de la CI en local avant de push :

**Windows (PowerShell) :**
```powershell
.\scripts\test-ci.ps1
```

**Linux/Mac (Bash) :**
```bash
chmod +x scripts/test-ci.sh
./scripts/test-ci.sh
```

## 🏗️ Détails des jobs

### Stage 1: Lint
- **lint:backend** - ESLint sur le code backend
- **lint:frontend** - ESLint sur le code frontend Next.js

### Stage 2: Test
- **test:backend** - Tests unitaires avec Jest, couverture 80%+
- **test:frontend** - Build test de Next.js

### Stage 3: Build
- **build:docker-compose** - Test du build complet (optionnel)
- **build:backend** - Image Docker du backend API
- **build:frontend** - Image Docker du frontend Next.js

## ⚙️ Détails techniques

### Cache
- Cache des dépendances Node.js par branche
- Cache séparé pour backend et frontend
- Cache Next.js (.next/cache/) pour builds plus rapides
- Optimisation avec compression rapide

### Artifacts
- Rapports de couverture backend (30 jours)
- Build frontend (.next/) (1-7 jours)
- Rapports JUnit pour les tests
- Images Docker taggées avec commit SHA

### Performance
- Temps cible : < 5 minutes
- Parallélisation des jobs lint et test
- Utilisation de `needs` pour optimiser l'ordre d'exécution
- Cache Docker layers pour builds rapides

### Images Docker
- **Backend**: `healthgraph-backend:latest` et `healthgraph-backend:$CI_COMMIT_SHORT_SHA`
- **Frontend**: `healthgraph-frontend:latest` et `healthgraph-frontend:$CI_COMMIT_SHORT_SHA`

---

*Dernière mise à jour : 2025-10-12*
