import requests
import json
import random
from datetime import datetime, timedelta
import os
import time
import argparse
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

BASE_URL = "https://hapi.fhir.org/baseR4"

# Configuration de session avec retry et connection pooling
def create_session():
    session = requests.Session()
    
    # Stratégie de retry pour gérer les erreurs temporaires
    retry_strategy = Retry(
        total=3,
        backoff_factor=1,  # 1s, 2s, 4s entre les retries
        status_forcelist=[429, 500, 502, 503, 504],
        allowed_methods=["GET"]
    )
    
    adapter = HTTPAdapter(
        max_retries=retry_strategy,
        pool_connections=10,
        pool_maxsize=10
    )
    
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    session.headers.update({'Accept': 'application/fhir+json'})
    
    return session

session = create_session()


def load_existing_patients(filename: str = 'patients_fhir.json'):
    """Charger les patients existants du fichier JSON"""
    if os.path.exists(filename):
        try:
            with open(filename, 'r', encoding='utf-8') as f:
                data = json.load(f)
                existing_ids = [p['id'] for p in data]
                print(
                    f"{len(existing_ids)} patient(s) déjà dans le fichier",
                    file=sys.stderr
                )
                return data, existing_ids
        except Exception as e:
            print(f"Erreur en chargeant le fichier: {e}", file=sys.stderr)
            return [], []
    return [], []


def fetch_patient_data(patient_id: str, six_years_ago: str):
    """Récupérer toutes les données d'un patient en parallèle avec rate limiting"""
    
    def safe_get(url):
        max_retries = 3
        for attempt in range(max_retries):
            try:
                # Délai entre requêtes pour éviter le rate limiting
                time.sleep(0.1)
                response = session.get(url, timeout=15)
                
                if response.status_code == 429:
                    # Attendre plus longtemps en cas de rate limit
                    wait_time = 2 ** attempt  # Backoff exponentiel
                    print(f"   Rate limit, attente {wait_time}s...", file=sys.stderr)
                    time.sleep(wait_time)
                    continue
                    
                response.raise_for_status()
                return response.json()
            except Exception as e:
                if attempt == max_retries - 1:
                    print(f"   Erreur {url}: {e}", file=sys.stderr)
                    return {}
                time.sleep(1)
        return {}
    
    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = {
            'patient': executor.submit(safe_get, f"{BASE_URL}/Patient/{patient_id}"),
            'observations': executor.submit(safe_get, f"{BASE_URL}/Observation?patient={patient_id}&date=gt{six_years_ago}&_count=100"),
            'medications': executor.submit(safe_get, f"{BASE_URL}/MedicationRequest?patient={patient_id}&status=active&_count=50"),
            'conditions': executor.submit(safe_get, f"{BASE_URL}/Condition?patient={patient_id}&_count=50"),
        }
        
        results = {}
        for key, future in futures.items():
            results[key] = future.result()
        
        return results


def search_patients_with_conditions(
    exclude_ids: list | None = None,
    max_patients: int = 10,
    max_attempts: int = 50,
) -> list:
    """
    Recherche des patients avec rate limiting amélioré
    """
    qualified_patients: list = []
    conditions = ['asthma', 'diabetes', 'hypertension']
    if exclude_ids is None:
        exclude_ids = []
    checked_patient_ids = set(exclude_ids)

    six_years_ago = (datetime.now() - timedelta(days=6 * 365)).strftime('%Y-%m-%d')

    print("Recherche de patients qualifiés...", file=sys.stderr)
    print(f"Objectif: {max_patients} patients", file=sys.stderr)
    print(f"Date de référence (6 ans): {six_years_ago}", file=sys.stderr)
    print(f"{len(exclude_ids)} patient(s) à exclure\n", file=sys.stderr)

    attempt = 0
    patients_analyzed = 0

    while len(qualified_patients) < max_patients and attempt < max_attempts:
        attempt += 1
        condition = random.choice(conditions)
        offset = random.randint(0, 200)
        count = 100

        print(f"\nTentative #{attempt} - Recherche {condition} (offset: {offset})...", file=sys.stderr)

        condition_url = f"{BASE_URL}/Condition?code:text={condition}&_count={count}&_offset={offset}"

        try:
            response = session.get(condition_url, timeout=15)
            response.raise_for_status()
            condition_data = response.json()
        except Exception as exc:
            print(f"   Erreur API: {exc}", file=sys.stderr)
            time.sleep(1)
            continue

        if 'entry' not in condition_data:
            print("   Aucun résultat à cet offset", file=sys.stderr)
            continue

        entries = condition_data.get('entry', [])
        random.shuffle(entries)
        
        candidate_ids = []
        for entry in entries:
            patient_ref = entry.get('resource', {}).get('subject', {}).get('reference')
            if patient_ref:
                patient_id = patient_ref.split('/')[-1]
                if patient_id not in checked_patient_ids:
                    candidate_ids.append(patient_id)
                    checked_patient_ids.add(patient_id)
        
        print(f"   {len(candidate_ids)} nouveaux patients à vérifier", file=sys.stderr)

        with ThreadPoolExecutor(max_workers=2) as executor:
            batch_size = min(5, len(candidate_ids))
            future_to_id = {
                executor.submit(fetch_patient_data, patient_id, six_years_ago): patient_id
                for patient_id in candidate_ids[:batch_size]
            }
            
            for future in as_completed(future_to_id):
                if len(qualified_patients) >= max_patients:
                    break
                
                patient_id = future_to_id[future]
                patients_analyzed += 1
                
                print(f"   Patient {patient_id} ({patients_analyzed} analysés)...", end=' ', file=sys.stderr)
                
                try:
                    data = future.result()
                except Exception as exc:
                    print(f"Erreur: {exc}", file=sys.stderr)
                    continue
                
                patient_data = data.get('patient', {})
                observations = data.get('observations', {}).get('entry', [])
                medications = data.get('medications', {}).get('entry', [])
                all_conditions = data.get('conditions', {}).get('entry', [])
                
                if not patient_data or 'id' not in patient_data:
                    print("Données patient invalides", file=sys.stderr)
                    continue
                
                if len(observations) == 0:
                    print("Pas d'observations récentes", file=sys.stderr)
                    continue
                
                if len(medications) == 0:
                    print("Pas de médications actives", file=sys.stderr)
                    continue
                
                patient_info = {
                    'id': patient_id,
                    'patient': patient_data,
                    'observations': observations,
                    'medications': medications,
                    'conditions': all_conditions,
                    'main_condition': condition,
                    'date_added': datetime.now().isoformat(),
                }
                
                qualified_patients.append(patient_info)
                
                name = get_patient_name(patient_data)
                age = get_age(patient_data.get('birthDate'))
                gender = patient_data.get('gender', 'N/A')
                
                print(f"QUALIFIÉ #{len(qualified_patients)}/{max_patients}", file=sys.stderr)
                print(f"      {name} ({gender}, {age} ans)", file=sys.stderr)
                print(f"      {len(all_conditions)} condition(s) | {len(observations)} obs. | {len(medications)} méd.", file=sys.stderr)

        print(f"\n   Progrès: {len(qualified_patients)}/{max_patients} patients trouvés ({patients_analyzed} analysés)", file=sys.stderr)

        if len(qualified_patients) < max_patients:
            time.sleep(1)

    if len(qualified_patients) < max_patients:
        print(f"\nSeulement {len(qualified_patients)}/{max_patients} patients trouvés après {attempt} tentatives", file=sys.stderr)
    else:
        print(f"\nObjectif atteint ! {max_patients} patients trouvés", file=sys.stderr)

    return qualified_patients


def get_patient_name(patient: dict) -> str:
    """Extraire le nom du patient."""
    if patient.get('name') and len(patient['name']) > 0:
        name = patient['name'][0]
        given = ' '.join(name.get('given', []))
        family = name.get('family', '')
        return f"{given} {family}".strip()
    return "Nom inconnu"


def get_age(birth_date: str | None) -> int | str:
    """Calculer l'âge."""
    if not birth_date:
        return "N/A"
    birth_year = int(birth_date.split('-')[0])
    current_year = datetime.now().year
    return current_year - birth_year


def main() -> None:
    """
    Fonction principale pour rechercher des patients et afficher
    les résultats en JSON.
    """
    parser = argparse.ArgumentParser(
        description=(
            "Recherche des patients sur un serveur FHIR "
            "et retourne les données en JSON."
        )
    )
    parser.add_argument(
        "--num-patients",
        type=int,
        default=10,
        help="Nombre de patients à rechercher.",
    )
    parser.add_argument(
        "--max-attempts",
        type=int,
        default=50,
        help="Nombre maximum de tentatives de recherche.",
    )
    args = parser.parse_args()

    print(
        f"Recherche de {args.num_patients} patients...",
        file=sys.stderr
    )

    patients = search_patients_with_conditions(
        max_patients=args.num_patients,
        max_attempts=args.max_attempts,
    )

    if not patients:
        print(
            "Aucun nouveau patient qualifié trouvé",
            file=sys.stderr
        )
        sys.exit(1)

    json.dump(patients, sys.stdout, indent=2, ensure_ascii=False)

    print(
        f"\nRecherche terminée. {len(patients)} patient(s) trouvé(s).",
        file=sys.stderr
    )


if __name__ == "__main__":
    main()
