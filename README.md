# Data Detective — « Peut-on faire confiance à ce résultat ? »

Plateforme de contrôle qualité de données : React + Vite + Tailwind + Recharts (frontend) / Django + DRF + Pandas + PostgreSQL (backend).

## Installation

### 1. Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows : .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                    # puis adapter ; ou USE_SQLITE=1 pour tester sans PostgreSQL
# PostgreSQL : createdb datadetective   (identifiants dans les variables DB_*)
python manage.py migrate
python manage.py runserver                              # http://localhost:8000  — doc API : /api/docs/
```
(Les variables d'environnement doivent être exportées : `export $(cat .env | xargs)` sous Linux/macOS.)

### 2. Frontend
```bash
cd frontend
npm install
npm run dev                                             # http://localhost:5173
```

### 3. Tests
```bash
cd backend && USE_SQLITE=1 python manage.py test
```

## Jeux de démonstration (`backend/demo/`)
- `clients_demo_defauts.csv` : manquants, doublons, e-mails invalides, âges impossibles, valeur non numérique, valeur aberrante, dates incohérentes.
- `ventes_demo_propre.csv` : fichier sain.

## Principe de fiabilité
Chaque anomalie vient d'une règle explicite (`backend/analysis/engine.py`). L'exactitude n'est jamais inventée : sans référence externe elle est marquée « non vérifiable » et exclue du score. Le verdict (fiable / partiellement fiable / non fiable) découle du score et de la gravité des anomalies, et les limites sont affichées.

## Structure
`backend/{accounts,datasets,analysis,anomalies,reports,history}` · `frontend/src/{components,pages,services,hooks,layouts,assets}`

## Contrôle de fiabilité (défi « Data Detective »)
Résultat contrôlé : le **score de qualité** et chaque **anomalie** (page Résultats → bouton « Contrôler ce résultat », ou « Comment ce score est-il calculé ? »).
1. **Source et règle** : règle de calcul, formule du score avec poids, valeurs réelles des lignes concernées (doublon : « identique à la ligne N »).
2. **Rejeu** : le même moteur est relancé sur une copie corrigée ; on compare résultat initial et résultat estimé (score, critère, anomalies, lignes). Le fichier n'est pas modifié.
3. **Décision** : « Accepter la correction » (appliquée au fichier, original sauvegardé en `.bak`) ou « Laisser à vérifier », avec un **motif obligatoire**, conservé dans l'anomalie, l'historique et le rapport PDF.

API : `GET /api/anomalies/<id>/source/` · `GET /api/anomalies/<id>/replay/` · `POST /api/anomalies/<id>/resolve/` (`action` = `accept` | `to_check`, `reason`).
Pas de correction inventée : médiane pour un nombre, valeur dominante seulement si elle existe, sinon « à compléter à la source ».
Tests : `cd backend && USE_SQLITE=1 python manage.py test`.
