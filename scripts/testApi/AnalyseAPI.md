# 🏥 Comparatif des API FHIR pour la récupération de données patient

## 🔧 Objectif du test

L’objectif était d’identifier l’API FHIR la plus adaptée pour extraire des **données patient** répondant à plusieurs critères médicaux :

- Patients atteints **d’asthme**, **diabète** ou **hypertension**  
- **Historique d’observations supérieur à 6 mois**  
- **Médications actives**  

Trois API FHIR open-source ont été testées :

1. **HAPI FHIR** → [https://hapi.fhir.org/baseR4](https://hapi.fhir.org/baseR4)  
2. **SMART on FHIR** → [https://launch.smarthealthit.org/v/r4/fhir](https://launch.smarthealthit.org/v/r4/fhir)  
3. **Synthea (SyntheticMass)** → [https://syntheticmass.mitre.org/v1/fhir](https://syntheticmass.mitre.org/v1/fhir)

---

## 📊 Tableau comparatif

| **API** | **HAPI FHIR** | **SMART on FHIR** | **Synthea (SyntheticMass)** |
|----------|----------------|------------------|-----------------------------|
| **Disponibilité** | Toujours disponible | Parfois hors ligne | Plus en service |
| **Authentification** | Aucune requise | OAuth2 obligatoire | Inexploitable |
| **Vitesse / stabilité** | Très stable | Moyenne | Inexploitable |
| **Historique Observation** | Données jusqu’à 6 ans | Peu d’historique disponible | Inexploitable |

---

## 🧰 Outils utilisés

- [**Postman**](https://idyie3.postman.co/workspace/healthgraph-ai~13b48d69-a658-4747-8d00-ee913edacc71/overview) : création d’une **collection complète** de requêtes pour les deux API fonctionnelles (**HAPI FHIR** et **SMART on FHIR**).
- [**Script Python**](./HAPI-FHIR/python_fhir_search.py) : pour automatiser la recherche et le croisement des ressources sur **HAPI FHIR**. Toutefois il a fallu chercher des historiques d’observations vieux de plus de 6 ans car il n'y en avait pas de plus récentes.

---

## 💡 Résultats et décision finale

**HAPI FHIR** est l’API retenue pour la récupération de données patients, car elle offre une **meilleure disponibilité**, une **compatibilité complète FHIR**, et des **résultats cohérents**, malgré un certain âge des observations disponibles.