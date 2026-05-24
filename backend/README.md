# Backend — ESSAI Churn API

API REST FastAPI qui sert les sorties du modèle de production (Stacking 5 bases) au dashboard React.

## Architecture

```
backend/
├── app/
│   ├── main.py              # FastAPI app + endpoints
│   ├── models.py            # FittedStacker (classe partagée avec le notebook)
│   ├── build_cache.py       # script de pré-calcul (à exécuter une fois)
│   ├── store.py             # store en mémoire chargé au démarrage
│   └── schemas.py           # contrats Pydantic
├── cache/                   # artefacts JSON pré-calculés (~170 KB)
└── requirements.txt
```

Le backend ne fait pas d'inférence en temps réel : tous les artefacts (prédictions sur le test set, courbes ROC/PR, SHAP locaux, KPIs, cohortes, etc.) sont **pré-calculés une fois** par `build_cache.py` à partir du `production_model.pkl` puis servis depuis un cache JSON. C'est plus rapide, plus léger, et le cache (~170 KB) peut être commité dans Git sans le `.pkl` (~200 MB).

## Installation

```bash
cd backend
python -m venv .venv     # ou réutiliser le .venv du projet
source .venv/bin/activate
pip install -r requirements.txt
```

## Construire le cache (une fois)

Pré-requis : avoir exécuté les notebooks `Feature_Engineering.ipynb` et `Production_Model.ipynb` pour générer `production_model.pkl` et `feature_engineered_data.csv` dans `Modeling/Final Model/`.

```bash
python -m app.build_cache
```

Sortie attendue :
```
✅ Cache construit : .../backend/cache
   Threshold optimal : 0.3285
   Test AUC          : 0.7029
   Test recall       : 0.9107
   200 clients sample
```

## Lancer le serveur

```bash
uvicorn app.main:app --reload --port 8000
```

- API : http://localhost:8000
- Documentation interactive (Swagger) : http://localhost:8000/docs
- Documentation Redoc : http://localhost:8000/redoc

## Endpoints

| Méthode | Endpoint                            | Description                                       |
|---------|-------------------------------------|---------------------------------------------------|
| GET     | `/api/health`                       | Statut + timestamp de chargement du cache         |
| GET     | `/api/kpis`                         | KPI overview (4 chiffres + variations)            |
| GET     | `/api/risk-distribution`            | Histogramme des scores (5 bins)                   |
| GET     | `/api/trend`                        | Évolution mensuelle 12 mois                       |
| GET     | `/api/top-areas`                    | Top 5 régions par taux de churn                   |
| GET     | `/api/urgent-alerts`                | Alertes prioritaires                              |
| GET     | `/api/customers`                    | Liste paginée et filtrable (200 sample)           |
| GET     | `/api/customers/{id}`               | Détail d'un client + SHAP local + historique      |
| GET     | `/api/areas`                        | Liste des régions disponibles                     |
| GET     | `/api/model/metrics`                | ROC-AUC, F1, recall, brier, matrice de confusion  |
| GET     | `/api/model/roc-curve`              | Courbe ROC réelle (200 points)                    |
| GET     | `/api/model/pr-curve`               | Courbe PR réelle (200 points)                     |
| GET     | `/api/model/feature-importance`     | Top 15 features (gain LightGBM)                   |
| GET     | `/api/cohorts`                      | Tranches d'ancienneté (observé vs prédit)         |
| GET     | `/api/cohorts/heatmap`              | Heatmap ancienneté × région                       |
| GET     | `/api/cohorts/funnel`               | Funnel de rétention                               |
| GET     | `/api/cohorts/segments`             | Segments High/Mid/Low value                       |
| POST    | `/api/campaigns`                    | Créer une campagne (en mémoire, démo)             |
| GET     | `/api/campaigns`                    | Liste des campagnes créées                        |

## Filtres `/api/customers`

| Paramètre      | Type      | Défaut | Description                                            |
|----------------|-----------|--------|--------------------------------------------------------|
| `scoreMin`     | float     | 0.0    | Score min (inclusif)                                   |
| `scoreMax`     | float     | 1.0    | Score max (inclusif)                                   |
| `tenureGroup`  | str       | —      | `0_12`, `12_24`, `24_36`, `36_plus`                    |
| `area`         | str       | —      | Région française exacte                                |
| `credit`       | str       | —      | `with` ou `without`                                    |
| `search`       | str       | ""     | Substring sur le `customerId`                          |
| `sortBy`       | str       | `churnProbability` | Aussi : `tenureMonths`, `arpu`, `eqpdays`  |
| `sortDir`      | str       | `desc` | `asc` ou `desc`                                        |
| `limit`        | int       | 20     | 1 à 200                                                |
| `offset`       | int       | 0      | Pour la pagination                                     |

## Reconstruire le cache après réentraînement

Si tu rejouent les notebooks et obtiens un nouveau `production_model.pkl` :

```bash
rm -rf cache/
python -m app.build_cache
# Redémarre uvicorn
```
