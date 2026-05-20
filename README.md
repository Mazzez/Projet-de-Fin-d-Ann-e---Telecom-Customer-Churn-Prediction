# Prédiction du churn télécom — Projet PFA ESSAI

Projet de fin d'année (1ère année) — École Supérieure de la Statistique et de l'Analyse de l'Information de Tunis (ESSAI). Le projet couvre l'intégralité du cycle d'un projet de *data science* appliqué à la prédiction du *churn* dans le secteur des télécommunications : exploration, prétraitement, *feature engineering*, modélisation, mise en production et restitution opérationnelle.

## Aperçu

- **Jeu de données brut** : 100 000 clients × 100 variables (49,56 % de churn, classes équilibrées).
- **Méthodologie** : *Complexity Ladder* en 6 niveaux, comparée sur 5 itérations distinctes.
- **Modèle de production** : *Stacking* à 5 bases (LightGBM + XGBoost + GradientBoosting + RandomForest + CatBoost) avec méta-apprenant régression logistique (C = 10), sur les 40 *features* sélectionnées par SHAP.
- **Performance test** : ROC-AUC = 0,7029 · F1 = 0,696 · Rappel = 0,911 au seuil opérationnel τ = 0,329.
- **Robustesse multi-graines** : AUC = 0,6991 ± 0,0036.

## Structure du dépôt

```
project/
├── Data/                   # Données brutes, datasets nettoyés et notebooks d'EDA
├── Modeling/               # 5 itérations de modélisation
│   ├── First attempt/      #   itération 1 — baseline et complexity ladder
│   ├── Sans_Seuil/         #   itération 2 — sans suppression d'outliers
│   ├── seuil = 15/         #   itération 3 — meilleure config exploratoire
│   ├── seuil = 20/         #   itération 4 — variante de seuil
│   └── Final Model/        #   itération 5 — modèle de production
├── Dashboard/
│   └── churn-dashboard/    # Application TypeScript + Vite + React 18
├── Rapport/                # Source LaTeX du rapport final (PDF inclus)
└── README.md               # Ce fichier
```

## Données

- `Data/Telecom_customer churn.csv` — données brutes (100 000 × 100).
- `Data/clean_data_(SEUIL=*).csv` — versions nettoyées avec différents seuils de tolérance aux valeurs manquantes (5, 10, 15, 20, 25, 30 %) plus une variante sans suppression.
- `Data/EDA_(SEUIL=*).ipynb` — notebooks d'analyse exploratoire correspondants, avec leurs exports HTML.
- `Data/COMPARAISON_EDA.md` — synthèse comparative des EDA.

Le seuil retenu pour la production est **SEUIL = 15 %**, qui offre le meilleur compromis entre conservation d'information et qualité du signal (115 variables conservées).

## Modélisation

Cinq itérations ont été menées en parallèle pour explorer l'espace des choix méthodologiques :

| Itération        | Données          | Test AUC | Champion                          |
|------------------|------------------|----------|-----------------------------------|
| First attempt    | SEUIL=15         | 0,7019   | LGB calibré (sigmoïde)            |
| Sans_Seuil       | brut (100k×109)  | 0,6968   | Stacking                          |
| seuil = 15       | SEUIL=15         | 0,7024   | Stacking LR @ τ=0,36              |
| seuil = 20       | SEUIL=20         | 0,6978   | XGBoost seul                      |
| **Final Model**  | **SEUIL=15**     | **0,7029** | **Stacking 5 bases + LR meta @ τ=0,329** |

Le modèle de production est livré dans `Modeling/Final Model/` :
- `Feature_Engineering.ipynb` — pipeline de FE et sélection top-40 SHAP.
- `Production_Model.ipynb` — entraînement, tuning Optuna, calibration, choix du seuil.
- `models/` — artefacts sérialisés.
- `RAPPORT_FINAL.md` — synthèse exécutive de l'itération.

## Dashboard

Application web TypeScript décrite dans `Dashboard/churn-dashboard/`. Elle restitue les sorties du modèle en cinq écrans : *Vue d'ensemble*, *Clients à risque*, *Profil client*, *Cohortes*, *Insights modèle*.

```bash
cd Dashboard/churn-dashboard
npm install
npm run dev      # serveur de développement sur http://localhost:5173/
npm run build    # build de production
```

Stack : React 18 + Vite 5 + Recharts 2, typage strict TypeScript. Les données sont actuellement *mockées* dans `src/data/mock.ts` ; le passage en production consiste à remplacer ce module par un client API.

## Rapport

Source LaTeX dans `Rapport/main.tex` (compilation `latexmk -xelatex main.tex` ou via TeX Live standard). Le PDF compilé `Rapport/main.pdf` fait 55 pages hors annexes et bibliographie. Le rapport est rédigé en français et structuré en 8 chapitres : introduction, fondements théoriques, données, prétraitement, *feature engineering*, modélisation, validation, *dashboard*, conclusion.

## Reproductibilité

Toutes les expérimentations utilisent `random_state = 42` et `StratifiedKFold(n_splits=5)`. Les hyperparamètres optimaux sont sérialisés avec les modèles. L'environnement Python est isolé dans `.venv/`.

## Auteur

Projet réalisé par un étudiant de 1ère année à l'ESSAI dans le cadre de l'*Atelier de statistique*, encadré par le corps enseignant de l'école.
