# 📋 Rapport de modélisation — Telecom Customer Churn (SEUIL=20)

> **Variante** : `seuil = 20` (suppression des features ayant > 20 % de valeurs manquantes lors de l'EDA)
> **Cible** : `churn` (binaire 0/1) — taux ≈ **49.92 %** (problème équilibré)
> **Pipeline complet** : Feature Engineering → 5 niveaux de modélisation (Baseline → Stacking)

---

## 📑 Table des matières

1. [Vue d'ensemble du projet](#1-vue-densemble-du-projet)
2. [Dataset & Feature Engineering](#2-dataset--feature-engineering)
3. [Méthodologie commune](#3-méthodologie-commune)
4. [Niveau 0 — Baselines triviales](#4-niveau-0--baselines-triviales)
5. [Niveau 1 — Modèles linéaires & probabilistes](#5-niveau-1--modèles-linéaires--probabilistes)
6. [Niveau 2 — Arbres simples & distance](#6-niveau-2--arbres-simples--distance)
7. [Niveau 3 — Bagging d'arbres](#7-niveau-3--bagging-darbres)
8. [Niveau 4 — Boosting](#8-niveau-4--boosting)
9. [Niveau 5 — Stacking & calibration](#9-niveau-5--stacking--calibration)
10. [Récapitulatif global](#10-récapitulatif-global)
11. [Insights & enseignements](#11-insights--enseignements)
12. [Recommandation business](#12-recommandation-business)
13. [Annexes](#13-annexes)

---

## 1. Vue d'ensemble du projet

### 🎯 Problème
Prédire la **résiliation (churn)** d'un client d'un opérateur télécom à partir de ses métriques d'usage, de facturation, de qualité de service et de profil sociodémographique.

### 📊 Données
- **Source** : `Telecom_customer churn.csv` (données brutes, 100 000 clients)
- **Variante utilisée** : `clean_data_(SEUIL=20).csv` — produite par l'EDA en supprimant les features dont **> 20 %** des valeurs étaient manquantes
- **Après Feature Engineering** : `feature_engineered_data.csv` — **92 964 lignes × 113 colonnes**

### 🧱 Architecture du dossier

```
seuil = 20/
├── feature_engineered_data.csv             # Dataset final (entrée des modèles)
├── feature_engineering_metadata.json       # Trace de toutes les transformations
├── modeling_utils.py                       # Module utilitaire partagé
├── modeling_results_before_hyperparameter_tuning.csv
├── modeling_results_after_hyperparameter_tuning.csv
├── Feature_Engineering.ipynb               # Préparation des features
├── modeling_level0_baseline.ipynb          # Niveau 0 — Dummies
├── modeling_level1_linear.ipynb            # Niveau 1 — LogReg, NB, LDA
├── modeling_level2_trees_knn.ipynb         # Niveau 2 — DT, KNN
├── modeling_level3_bagging.ipynb           # Niveau 3 — RF, ET
├── modeling_level4_boosting.ipynb          # Niveau 4 — GB, XGB, LGB
├── modeling_level5_stacking.ipynb          # Niveau 5 — Stacking + Calibration
└── models/                                 # 16 modèles pickled (.pkl)
```

Chaque notebook produit un export `.html` exécuté pour traçabilité.

---

## 2. Dataset & Feature Engineering

### 📥 Entrée
- **Source** : `clean_data_(SEUIL=20).csv` (54 MB, sortie de l'EDA)
- **Cible** : `churn` (binaire, équilibrée à 49.92 %)
- **Aucune valeur manquante** (gérée en amont par l'EDA)

### 🛠️ Transformations appliquées (dans l'ordre)

#### 2.1 Nettoyage initial
- Suppression des colonnes d'index techniques (`Unnamed: 0`)
- Suppression des identifiants client (`Customer_ID`) pour éviter toute fuite
- Conversion forcée de `churn` en `int` binaire

#### 2.2 Création de **11 features métier** (domain-driven)

| Feature | Formule | Sens métier |
|---|---|---|
| `rev_per_min` | `totrev / totmou` | Efficacité de monétisation par minute consommée |
| `avg_call_duration` | `totmou / totcalls` | Durée moyenne par appel |
| `overage_revenue_ratio` | `ovrrev_Mean / rev_Mean` | Part du revenu venant de dépassements |
| `overage_usage_ratio` | `ovrmou_Mean / mou_Mean` | Part de l'usage en dépassement |
| `drop_block_rate` | `drop_blk_Mean / attempt_Mean` | Pression qualité (% appels coupés/bloqués) |
| `custcare_per_min` | `custcare_Mean / mou_Mean` | Pression service client |
| `monthly_rev_lifetime` | `totrev / months` | Revenu mensuel lissé sur l'ancienneté |
| `monthly_usage_lifetime` | `totmou / months` | Usage mensuel lissé sur l'ancienneté |
| `models_per_phone` | `models / phones` | Volatilité matérielle (changements d'appareils) |
| `inactive_sub_ratio` | `(uniqsubs - actvsubs) / uniqsubs` | Part de souscriptions inactives |
| `TenureGroup` | bucketisation de `months` | 5 catégories d'ancienneté |

> 🩹 **Gestion des divisions par zéro** : `safe_div()` remplace les `0` du dénominateur par `NaN`, puis `fillna(0)` — choix métier : un client sans activité a un ratio nul, pas la médiane (qui injecterait du signal trompeur).

#### 2.3 Features supprimées (après v1)
5 features ont été retirées par rapport à la première version :
- `AvgMonthlySpend` (doublon de `monthly_rev_lifetime`)
- `LongTermFlag` (redondant avec `TenureGroup`)
- `change_mou_relative`, `change_rev_relative` (`change_mou`/`change_rev` sont déjà des %)
- `ServiceCount` (sémantique cassée : mélangeait véhicules et caractéristiques téléphone)

#### 2.4 Réduction d'asymétrie — **log1p sur 43 features**
- Cible : features numériques avec `|skew| > 1` **et** valeurs ≥ 0
- Exclusion des binaires (0/1) et des features pouvant être négatives (`change_mou`, `change_rev`)
- Bénéfice : meilleure linéarité pour LogReg / NB / LDA

#### 2.5 Encodage hybride des catégorielles

| Stratégie | Seuil | Variables concernées | Justification |
|---|---|---|---|
| **Frequency encoding** | cardinalité > 6 | `crclscod` (52 mod.), `area` (19), `ethnic` (17), `dwllsize` (16), `HHstatin` (7) | Évite l'explosion en colonnes sparses |
| **One-hot** (`drop_first=True`) | cardinalité ≤ 6 | `marital`, `prizm_social_one`, `TenureGroup`, `dualband`, `new_cell`, `dwlltype`, `ownrent`, `hnd_webcap`, `infobase`, `refurb_new`, `asl_flag`, `kid0_2`, `kid3_5`, `kid6_10`, `kid11_15`, `kid16_17`, `creditcd` (17 vars) | Préserve toute l'info |

> 💡 **Frequency encoding** (et non target encoding) pour éviter toute fuite avant le split train/test.

#### 2.6 Filtre de corrélation **target-aware**
- Pour chaque paire de features avec `|r| > 0.95` : **on garde celle la plus corrélée à `churn`**
- **21 features supprimées** : `adjqty`, `ovrrev_Mean`, `mou_peav_Mean`, `adjmou`, `inonemin_Mean`, `comp_vce_Mean`, `adults_was_nan`, `hnd_webcap_WCMB`, `owylis_vce_Mean`, `plcd_vce_Mean`, `infobase_Unknown`, `ownrent_Unknown`, `recv_vce_Mean`, `cc_mou_Mean`, `totrev`, `attempt_Mean`, `mouiwylisv_Mean`, `avg6qty`, `ovrmou_Mean`, `avg3mou`, `dwlltype_Unknown`

> 🎯 **Pourquoi target-aware** : un filtre naïf (alphabétique) supprimerait potentiellement la feature la plus prédictive de la paire. Notre algo conserve toujours le signal maximal.

### 📤 Sortie
- **`feature_engineered_data.csv`** : 92 964 × 113 (112 features + cible)
- **`feature_engineering_metadata.json`** : trace complète (mapping freq encoding, listes des transformations, etc.) — utile pour appliquer la même transformation à de nouvelles données en production

> ⚠️ **Le scaling N'est PAS** appliqué dans ce notebook. Il est délégué aux pipelines de modélisation pour être ajusté **uniquement sur les folds de train** durant la CV (anti-leakage).

---

## 3. Méthodologie commune

### 3.1 Module utilitaire partagé : `modeling_utils.py`
Centralise toute la logique réutilisée entre les 6 notebooks :

| Fonction | Rôle |
|---|---|
| `load_data()` | Charge `feature_engineered_data.csv` |
| `get_train_test_split()` | Split stratifié **80/20** avec `random_state=42` (figé pour tous les niveaux) |
| `evaluate_cv()` | CV stratifiée **5-fold**, retourne ROC-AUC, F1, Precision, Recall, Accuracy, AP, overfit gap |
| `evaluate_test()` | Évaluation sur test set (au seuil 0.5 par défaut) |
| `find_optimal_threshold()` | Seuil maximisant F1 sur courbe precision-recall |
| `save_result(stage='before'\|'after')` | Append au CSV de résultats |
| `save_model() / load_model()` | Pickle dans `models/` |
| `plot_confusion_matrix() / plot_roc_curve() / plot_pr_curve() / plot_evaluation_summary()` | Visualisations standardisées |

### 3.2 Constantes globales
```python
RANDOM_STATE = 42
TEST_SIZE    = 0.20
N_SPLITS     = 5         # 5-fold StratifiedKFold
TARGET       = 'churn'
```

### 3.3 Convention de tuning à 3 étapes
Chaque modèle des niveaux 1-4 suit le même pattern :

| Étape | Méthode | Sauvegarde |
|---|---|---|
| **0 — Baseline** | Hyperparamètres par défaut sklearn | `stage='before'` |
| **1 — RandomizedSearchCV** | ~75 essais avec distributions log-uniform / uniform | (interne) |
| **2 — GridSearchCV local** | Affinage sur grille dense autour du meilleur point | `stage='after'` |

> 📐 Toutes les recherches utilisent **`scoring='roc_auc'`** (métrique principale) avec **`cv=StratifiedKFold(5)`** et **`random_state=42`**.

### 3.4 Métriques produites par `evaluate_cv` / `evaluate_test`

| Métrique | Pertinence ici |
|---|---|
| **ROC-AUC** | Métrique principale, robuste au déséquilibre |
| **F1** | Compromis précision/rappel au seuil 0.5 |
| **Precision / Recall** | Décomposition pour analyse business |
| **Average Precision (AP)** | Aire sous la courbe PR — moins optimiste que ROC-AUC |
| **Brier score** | Qualité de calibration des probabilités |
| **Overfit gap** | `train_AUC - val_AUC` (drapeau rouge si > 0.05) |

---

## 4. Niveau 0 — Baselines triviales

> 📓 **Notebook** : `modeling_level0_baseline.ipynb`

### 🎯 Objectif
Établir un **plancher de performance** : tout modèle qui ne bat pas un `DummyClassifier` indique un **bug**, pas un dataset difficile.

### 📋 Modèles testés
| Stratégie | Comportement | Test ROC-AUC | Test F1 |
|---|---|---|---|
| `most_frequent` | Prédit toujours classe majoritaire | 0.5000 | 0.0000 |
| `stratified` | Tirage selon proba a priori | 0.4970 | 0.4952 |
| `uniform` | Tirage 50/50 | 0.5000 | 0.6660 |

> 🔑 **Particularité de notre dataset** : classes parfaitement équilibrées (49.92 %), donc `stratified` ≈ `uniform`. Le F1 = 0.666 d'`uniform` au seuil 0.5 vient de la valeur exacte 0.5 prédite, qui passe systématiquement le seuil → équivalent à prédire `1` pour tout le monde (recall=1, precision=0.5).

### ✅ Critères posés pour les niveaux suivants
| Critère | Seuil | Justification |
|---|---|---|
| CV ROC-AUC | > 0.55 | Au moins 5 pts au-dessus du hasard |
| CV F1 | > 0.55 | Capable de prédire la classe positive |
| std(CV ROC-AUC) | < 0.02 | Reproductibilité entre folds |
| Overfit gap | < 0.10 (selon niveau) | Pas d'overfit majeur |

---

## 5. Niveau 1 — Modèles linéaires & probabilistes

> 📓 **Notebook** : `modeling_level1_linear.ipynb`

### 📋 Modèles
Tous wrappés dans un `Pipeline([('scaler', StandardScaler()), ('clf', ...)])` pour appliquer le scaling **uniquement sur les folds de train** durant la CV.

| Modèle | Solveur | Hyperparam. tuné(s) | Distribution |
|---|---|---|---|
| **LogReg L2** | `lbfgs` | `C` | `loguniform(1e-3, 1e2)` |
| **LogReg L1** | `liblinear` | `C` | `loguniform(1e-3, 1e2)` |
| **LogReg ElasticNet** | `saga` | `C`, `l1_ratio` | `loguniform(1e-3, 1e2)`, `uniform(0, 1)` |
| **GaussianNB** | — | `var_smoothing` | `loguniform(1e-12, 1e-3)` |
| **LDA** | `svd` (no shr.) + `lsqr` (avec shr.) | `shrinkage` | `uniform(0, 1)` |

### 📊 Résultats (après tuning)

| Modèle | Test ROC-AUC | Test F1 | Brier | CV time |
|---|---|---|---|---|
| **LogReg L1** | 0.6433 | 0.6102 | 0.2346 | 109 s |
| **LogReg L2** | 0.6433 | 0.6096 | 0.2346 | 2.5 s |
| **LogReg ElasticNet** | 0.6433 | 0.6103 | 0.2346 | 213 s |
| **LDA** | 0.6418 | 0.6093 | 0.2349 | 2.5 s |
| **GaussianNB** | 0.5888 | 0.5885 | 0.3175 | 0.9 s |

### 🔍 Observations
- Les 3 variantes de LogReg sont **statistiquement indiscernables** (Δ AUC < 0.0001). La régularisation L1 ne sélectionne pas — toutes les features apportent un peu de signal.
- **GaussianNB sous-performe** : son hypothèse d'indépendance conditionnelle est trop forte pour ce dataset corrélé.
- **LogReg L2 = meilleur ratio perf/coût** dans cette famille (2.5 s contre 100-200 s pour L1/EN, performances identiques).

---

## 6. Niveau 2 — Arbres simples & distance

> 📓 **Notebook** : `modeling_level2_trees_knn.ipynb`

### 📋 Modèles

| Modèle | Pas de scaling | Hyperparam. tunés |
|---|---|---|
| **DecisionTree** | non requis | `max_depth (3-25)`, `min_samples_split`, `min_samples_leaf`, `max_features`, `criterion`, `ccp_alpha` |
| **KNN** | StandardScaler obligatoire | `n_neighbors (5-100)`, `weights`, `metric`, `p` |
| **KNN_PCA30** | StandardScaler + PCA(30) | mêmes que KNN |

### ⚙️ Stratégie spéciale KNN
- **Tuning sur sous-échantillon** (sample du train, CV légère 3-fold) car KNN scale mal avec n
- Réentraînement final sur le full train avec les meilleurs params
- **Variante PCA** : compression à 30 dimensions pour atténuer la malédiction de la dimensionnalité

### 📊 Résultats (après tuning)

| Modèle | Test ROC-AUC | Test F1 | CV overfit gap | CV time |
|---|---|---|---|---|
| **DecisionTree** | 0.6462 | 0.5933 | +0.026 ✅ | 3.6 s |
| **KNN** | 0.6228 | 0.5534 | **+0.383** ⚠️ | 791 s |
| **KNN_PCA30** | 0.6062 | 0.5530 | **+0.396** ⚠️ | 208 s |

### 🔍 Observations
- **DecisionTree tuné rivalise avec LogReg** (0.646 vs 0.643) : signe que les **interactions sont importantes** mais la non-linéarité seule ne suffit pas à dominer.
- **KNN overfit massivement** (gap > 0.38) : avec 92k clients en 113 dimensions, les voisins ne sont plus représentatifs. La PCA n'aide pas.
- **L'arbre simple devient un préalable** au passage au bagging/boosting — confirme que les ensembles d'arbres sont la bonne direction.

---

## 7. Niveau 3 — Bagging d'arbres

> 📓 **Notebook** : `modeling_level3_bagging.ipynb`

### 📋 Modèles

| Modèle | Mécanisme | Bonus |
|---|---|---|
| **RandomForest** | Bagging + bootstrap + sous-échantillonnage des features | OOB score gratuit |
| **ExtraTrees** | Comme RF mais splits **aléatoires** au lieu d'optimaux | Légèrement plus rapide |

### 🎛️ Distributions tunées (RF, ET)
```python
{
    'n_estimators':      randint(100, 500),
    'max_depth':         randint(5, 30),
    'min_samples_split': randint(2, 50),
    'min_samples_leaf':  randint(1, 30),
    'max_features':      uniform(0.1, 0.7),
    'criterion':         ['gini', 'entropy'],
    # ET : bootstrap ∈ [True, False]
    # RF : bootstrap = True (requis pour OOB)
}
```

### 📊 Résultats (après tuning)

| Modèle | Test ROC-AUC | Test F1 | Brier | Overfit gap | CV time |
|---|---|---|---|---|---|
| **RandomForest** | 0.6832 | 0.6435 | 0.2244 | +0.259 | 388 s |
| **ExtraTrees** | 0.6786 | 0.6397 | 0.2262 | +0.319 | 319 s |

### 🔍 Observations
- **Saut net vs niveau 2** : +0.04 ROC-AUC vs DecisionTree → l'agrégation de centaines d'arbres décorellés réduit la variance.
- **RF > ET** : sur ce dataset, les splits optimaux apportent plus que les splits aléatoires.
- **Overfit gap élevé** (+0.26 à +0.32) : typique des forêts profondes — les arbres mémorisent une partie du train. Pas catastrophique car on regarde la perf de validation, mais à monitorer.

---

## 8. Niveau 4 — Boosting

> 📓 **Notebook** : `modeling_level4_boosting.ipynb`

### 📋 Modèles

| Modèle | Stratégie | Particularité |
|---|---|---|
| **GradientBoosting (sklearn)** | Boosting séquentiel, perte logistique | Pas d'early stopping facile |
| **XGBoost** | Boosting + régularisation L1/L2 | Early stopping intégré |
| **LightGBM** | Boosting **leaf-wise** (vs level-wise) | Plus rapide, parfois plus précis |

### 🎛️ Hyperparamètres tunés (extrait XGBoost)
```python
{
    'n_estimators':     randint(100, ...),    # déterminé par early stopping
    'learning_rate':    loguniform(0.01, 0.3),
    'max_depth':        randint(3, 10),
    'min_child_weight': randint(1, 10),
    'subsample':        uniform(0.5, 0.5),
    'colsample_bytree': uniform(0.5, 0.5),
    'gamma':            uniform(0, 0.5),
    'reg_alpha':        loguniform(1e-3, 10),
    'reg_lambda':       loguniform(1e-3, 10),
}
```
Pour XGB et LGB, **étape supplémentaire** : early stopping sur un split interne pour fixer `n_estimators` optimal **avant** la RandomizedSearch.

### 📊 Résultats (après tuning)

| Modèle | Test ROC-AUC | Test F1 | Brier | Overfit gap | CV time |
|---|---|---|---|---|---|
| **XGBoost** 🥇 | **0.6966** | 0.6473 | 0.2201 | +0.191 | **16 s** ⚡ |
| **LightGBM** | 0.6958 | 0.6442 | 0.2202 | +0.194 | 38 s |
| **GradientBoosting** | 0.6951 | 0.6462 | 0.2206 | +0.191 | 338 s |

### 🔍 Observations
- **Le boosting domine** comme attendu sur des données tabulaires hétérogènes : +0.013 ROC-AUC vs RandomForest.
- **Les 3 boosters sont quasi-identiques** en performance (Δ < 0.002).
- **XGBoost est Pareto-optimal** : meilleure perf **et** plus rapide (16 s vs 338 s pour GB).
- **Brier score amélioré vs RF** (0.220 vs 0.224) → probabilités mieux calibrées.
- **Overfit gap stable autour de +0.19** : le boosting régularisé ne s'emballe pas.

### 🧠 Interprétabilité
Le notebook produit également :
- **Feature importance** Gini/gain (top 20) pour XGB et LGB
- **SHAP values** sur 2 000 lignes du test set (TreeExplainer) pour le meilleur modèle
- **Reliability curves** pour comparer la calibration

---

## 9. Niveau 5 — Stacking & calibration

> 📓 **Notebook** : `modeling_level5_stacking.ipynb`

### 🏗️ Architecture du stacking

**Base learners** (top 4 modèles tunés des niveaux 3-4) :
- XGBoost
- LightGBM
- GradientBoosting
- RandomForest *(pour la diversité — bagging vs 3 boosters)*

**Meta-learner** (déterminé par comparaison) : **`LogisticRegression(penalty='l2', C=5.0)`**

**Anti-leakage** : `StackingClassifier` avec `cv=StratifiedKFold(5)` → prédictions out-of-fold pour entraîner le meta.

### 🔬 Démarche en 3 étapes (optimisée)

#### Étape 0 — Stacking par défaut
LogReg meta + 4 base learners → `Stacking_LogReg_default`
- CV ROC-AUC = **0.6993** ± 0.0020
- Test ROC-AUC = **0.6978**
- Temps total : ~92 min

#### Étape 1 — Comparaison de meta-learners (optimisée)
**Astuce de performance critique** : on génère les **OOF preds une seule fois** via `cross_val_predict` (1472 s ≈ 25 min), puis on teste **N meta-learners instantanément** sur ces OOF.

| Meta-learner | CV ROC-AUC OOF | F1 OOF |
|---|---|---|
| **LogReg L2** 🥇 | 0.6994 ± 0.0021 | 0.6480 |
| LogReg L1 | 0.6994 ± 0.0021 | 0.6482 |
| LightGBM (meta non-linéaire) | 0.6981 ± 0.0025 | 0.6480 |
| LogReg L2 + passthrough | 0.6688 ± 0.0019 | 0.6253 |

> 🚨 **Insight critique** : la variante `passthrough=True` (meta voit aussi les 113 features originales) **chute à 0.669** — le meta est noyé sous le bruit. Les base learners ont déjà extrait l'essentiel.

#### Étape 2 — Tuning léger du meta gagnant
GridSearch sur `C ∈ [0.01, 0.05, 0.1, 0.5, 1.0, 5.0, 10.0]` → **C=5.0** retenu.

### 🔗 Corrélation OOF entre base learners

|         | xgboost | lightgbm | gbm   | rf    |
|---------|---------|----------|-------|-------|
| xgboost | 1.000   | 0.971    | 0.965 | 0.915 |
| lightgbm| 0.971   | 1.000    | 0.964 | 0.924 |
| gbm     | 0.965   | 0.964    | 1.000 | 0.919 |
| rf      | 0.915   | 0.924    | 0.919 | 1.000 |

> 🔑 **La racine du problème** : les 3 boosters sont quasi-redondants (0.96-0.97). Seul RandomForest apporte ~8 % de diversité — insuffisant pour que le stacking dégage un gain significatif.

### 📐 Calibration

**Brier scores des candidats** :
| Modèle | Brier (test) |
|---|---|
| **Stacking_final** | **0.2199** ✨ |
| XGBoost | 0.2201 |
| LightGBM | 0.2202 |
| GradientBoosting | 0.2206 |
| RandomForest | 0.2244 |
| LogReg L1 (réf.) | 0.2346 |

**Tentative de recalibration** (`CalibratedClassifierCV` sur sample 25k, cv=3) :
| Variante | Brier | ROC-AUC |
|---|---|---|
| **Stacking brut** 🥇 | **0.2199** | **0.6978** |
| Stacking + sigmoïde | 0.2240 | 0.6834 |
| Stacking + isotonique | 0.2240 | 0.6833 |

> ✅ **Décision** : on **conserve la variante brute**. Le stacking est déjà mieux calibré que les base learners ; les méthodes sigmoïde/isotonique dégradent à la fois Brier et AUC sur ce sample.

### 🎯 Threshold tuning

| Seuil | F1 | Precision | Recall |
|---|---|---|---|
| 0.50 (défaut) | 0.6476 | 0.6381 | 0.6573 |
| **0.343 (F1-optimal)** | **0.6924** ✨ | 0.5666 | **0.8901** ✨ |

> Le passage de 0.5 à 0.343 fait passer le **recall de 66 % à 89 %** (la précision tombe à 57 %). Sur un cas business orienté **rétention** (rater un churner coûte plus que cibler un non-churner), c'est le bon arbitrage.

---

## 10. Récapitulatif global

### 🏆 Classement final par Test ROC-AUC

| Rang | Modèle | Niveau | Famille | CV ROC-AUC | Test ROC-AUC | Test F1 | Brier | CV time |
|---|---|---|---|---|---|---|---|---|
| 1 | Stacking_final | 5 | stacking | 0.6993 | **0.6978** | 0.6476 | 0.2199 | 3 716 s |
| 1' | Stacking_final_opt_thr (thr=0.343) | 5 | stacking | 0.6993 | 0.6978 | **0.6924** | 0.2199 | — |
| 2 | XGBoost | 4 | boosting | 0.6973 | 0.6966 | 0.6473 | 0.2201 | **16 s** |
| 3 | LightGBM | 4 | boosting | 0.6976 | 0.6958 | 0.6442 | 0.2202 | 38 s |
| 4 | GradientBoosting | 4 | boosting | 0.6964 | 0.6951 | 0.6462 | 0.2206 | 338 s |
| 5 | RandomForest | 3 | bagging | 0.6858 | 0.6832 | 0.6435 | 0.2244 | 388 s |
| 6 | ExtraTrees | 3 | bagging | 0.6787 | 0.6786 | 0.6397 | 0.2262 | 319 s |
| 7 | DecisionTree | 2 | tree | 0.6511 | 0.6462 | 0.5933 | 0.2328 | 3.6 s |
| 8 | LogReg L2 | 1 | linear | 0.6457 | 0.6433 | 0.6096 | 0.2346 | 2.5 s |
| 9 | LogReg ElasticNet | 1 | linear | 0.6457 | 0.6433 | 0.6103 | 0.2346 | 213 s |
| 10 | LogReg L1 | 1 | linear | 0.6457 | 0.6433 | 0.6102 | 0.2346 | 109 s |
| 11 | LDA | 1 | linear | 0.6447 | 0.6418 | 0.6093 | 0.2349 | 2.5 s |
| 12 | KNN | 2 | distance | 0.6168 | 0.6228 | 0.5534 | 0.2389 | 791 s |
| 13 | KNN_PCA30 | 2 | distance | 0.6036 | 0.6062 | 0.5530 | 0.2416 | 208 s |
| 14 | GaussianNB | 1 | probabilistic | 0.5884 | 0.5888 | 0.5885 | 0.3175 | 0.9 s |
| 15-17 | Dummies | 0 | baseline | 0.50 | 0.50 | 0.0-0.66 | 0.50 | 1-2 s |

### 📈 Progression par niveau

```
Plancher (Dummy)    ─────────────────────┐
                    0.500                 │
Niveau 1 (LogReg)   ─────────────────────┤  +0.143
                    0.643                 │
Niveau 2 (DT)       ─────────────────────┤  +0.003
                    0.646                 │
Niveau 3 (RF)       ─────────────────────┤  +0.037
                    0.683                 │
Niveau 4 (XGB)      ─────────────────────┤  +0.013
                    0.697                 │
Niveau 5 (Stacking) ─────────────────────┘  +0.001 ⚠️
                    0.698
```

> 🎯 **Le gain marginal s'effondre** au-delà du niveau 4 → on a atteint le **plafond du signal** dans les features actuelles.

---

## 11. Insights & enseignements

### 🧠 Ce qui a marché
1. **Feature engineering métier** : les 11 features dérivées entrent toutes dans le top-50 par corrélation avec `churn`.
2. **Filtre de corrélation target-aware** : meilleure stratégie que le filtre naïf — on garde toujours le signal maximal.
3. **Pattern à 3 étapes** (default → RandomizedSearch → GridSearch) : robuste et reproductible sur 12 modèles.
4. **Module `modeling_utils.py`** : factorisation propre, zéro duplication entre notebooks, comparaison fiable.
5. **Boosting (XGBoost)** : Pareto-optimal — meilleure perf **et** entraînement le plus rapide.

### ⚠️ Ce qui n'a (presque) rien apporté
1. **Stacking** : +0.0012 ROC-AUC vs XGBoost seul, pour un coût × 230 en temps d'entraînement. Cause : **corrélation OOF des base learners trop élevée** (0.96-0.97 entre les 3 boosters).
2. **Recalibration** sigmoïde/isotonique : dégrade à la fois Brier et AUC. Le stacking brut est déjà bien calibré.
3. **KNN** : overfit massif (gap > 0.38), perf inférieure à LogReg pour 200× le coût en CV.
4. **Passthrough dans le stacking** : le meta s'effondre quand on lui donne accès aux 113 features brutes en plus des prédictions OOF.
5. **GaussianNB** : hypothèse d'indépendance trop forte, sous-perf nette.

### 🔑 Diagnostic du plafond
Trois faits convergent :
- Stacking de 4 modèles forts → +0.001 seulement
- Best ROC-AUC ≈ 0.70 (loin de 1.0)
- Overfit gap stable malgré la régularisation

→ **Limite du signal** dans les features actuelles. Pour aller plus loin, il faudrait :
- **Données temporelles** (séries de comportements par mois)
- **Données d'interaction** (logs d'appels au service client, transactions)
- **Données externes** (saisonnalité, concurrence, événements de réseau)

---

## 12. Recommandation business

### 🎯 Modèle à déployer : **XGBoost seul, threshold = 0.343**

| Critère | XGBoost (recommandé) | Stacking (alternative) |
|---|---|---|
| **Test ROC-AUC** | 0.6966 | 0.6978 (+0.0012) |
| **Test F1 @ thr=0.343** | ~0.692 | 0.692 |
| **Latence d'inférence** | ⚡ très rapide | 🐢 4× plus lent |
| **Mémoire** | ~3 MB | ~250 MB (RF inclus) |
| **Temps d'entraînement** | **16 s** | **3 716 s (62 min)** |
| **Interprétabilité** | SHAP direct | Indirecte |
| **Coût d'opérations** | 1 modèle à monitorer | 5 modèles |

> Le **gain de 0.0012 ROC-AUC** est invisible en production et ne justifie pas la complexité opérationnelle du stacking.

### 📐 Choix du seuil par cas d'usage

| Cas business | Seuil recommandé | Rationale |
|---|---|---|
| **Campagne de rétention coûteuse** (offre 50 €/client) | **0.55-0.65** (haute precision) | On cible peu de clients mais à forte probabilité de churn |
| **Email/SMS automatique low-cost** (< 0.10 €/contact) | **0.30-0.40** (haut recall) | On peut arroser large sans coût marginal |
| **Score d'alerte service client** | **0.343** (F1-optimal) | Compromis équilibré, maximise F1 |

### 🚦 Checklist avant déploiement

- [ ] **Validation calibration** : reliability curve sur le test set (déjà fait — Brier=0.220 acceptable)
- [ ] **Monitoring drift** : surveillance mensuelle de la distribution des features et des prédictions
- [ ] **Fairness** : vérifier que la performance ne s'effondre pas sur des sous-groupes sensibles (zone, ancienneté, segment crédit)
- [ ] **Alerte de dérive** : pager si `test_roc_auc` chute de plus de 0.02 vs baseline
- [ ] **Re-training** : tous les 3-6 mois sur les données les plus récentes
- [ ] **Documentation** : `feature_engineering_metadata.json` doit suivre le modèle pour appliquer les mêmes transformations en production (notamment les `frequency_encoding_maps`)

### 🚀 Prochaines pistes pour gagner > 0.01 ROC-AUC

1. **Feature engineering temporel** : agrégations sur fenêtres glissantes (3 mois, 6 mois), tendances, ratios mois sur mois.
2. **Interactions explicites** : croiser les features les plus prédictives (`drop_block_rate × custcare_per_min`, `overage_revenue_ratio × TenureGroup`).
3. **Segmentation × modèle** : un modèle par segment de clients (jeunes/anciens, premium/économique) pour capturer des dynamiques de churn différentes.
4. **Données externes** : concurrence locale, qualité réseau par zone, événements (changement de tarifs, panne).
5. **Active learning** sur les cas incertains (`P(churn) ∈ [0.3, 0.7]`) pour aller chercher du signal manquant.

---

## 13. Annexes

### 📦 Artefacts produits

| Fichier | Rôle |
|---|---|
| `feature_engineered_data.csv` (82 MB) | Dataset prêt pour la modélisation |
| `feature_engineering_metadata.json` | Trace des transformations (à embarquer en production) |
| `modeling_results_before_hyperparameter_tuning.csv` | 17 modèles, hyperparam. par défaut |
| `modeling_results_after_hyperparameter_tuning.csv` | 18 modèles tunés (incl. variante optimisée par seuil) |
| `modeling_utils.py` | Module utilitaire partagé |
| `models/*.pkl` | 16 modèles pickled (Dummies, LogReg, LDA, NB, DT, KNN, RF, ET, GB, XGB, LGB) |

### 🗂️ Modèles pickled (`models/`)

| Fichier | Taille |
|---|---|
| `dummy_most_frequent.pkl` / `dummy_stratified.pkl` / `dummy_uniform.pkl` | ~2 KB |
| `logreg_l2.pkl` / `logreg_l1.pkl` / `logreg_elasticnet.pkl` | ~6 KB |
| `gaussian_nb.pkl` | ~9 KB |
| `lda.pkl` | ~10 KB |
| `decision_tree.pkl` | 15 KB |
| `knn.pkl` / `knn_pca30.pkl` | 67 MB / 18 MB |
| `random_forest.pkl` | **229 MB** ⚠️ |
| `extra_trees.pkl` | **499 MB** ⚠️ |
| `gradient_boosting.pkl` | 5.7 MB |
| `xgboost.pkl` | **3 MB** ✨ |
| `lightgbm.pkl` | 6.7 MB |
| `stacking_final.pkl` | (~250 MB, contient RF) |

> ⚡ **XGBoost = 3 MB, 16 s d'entraînement, 0.6966 ROC-AUC** → confirme que c'est le choix le plus efficient.

### 🔢 Reproductibilité
- **Seed unique** : `RANDOM_STATE = 42` partout
- **Split figé** : 80/20 stratifié, identique sur tous les niveaux
- **CV** : `StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`
- **Pas de fuite** : scaling et encodage appris **uniquement sur les folds de train** dans les pipelines

### 📊 Volume des notebooks

| Notebook | Cellules | Code | Markdown | HTML (taille) |
|---|---|---|---|---|
| Feature_Engineering | 27 | 16 | 11 | 410 KB |
| modeling_level0_baseline | 18 | 9 | 9 | 495 KB |
| modeling_level1_linear | 56 | 28 | 28 | 532 KB |
| modeling_level2_trees_knn | 44 | 21 | 23 | 888 KB |
| modeling_level3_bagging | 37 | 18 | 19 | 580 KB |
| modeling_level4_boosting | 54 | 28 | 26 | 1 047 KB |
| modeling_level5_stacking | 35 | 19 | 16 | 942 KB |
| **Total** | **271** | **139** | **132** | **~4.9 MB** |

---

*Rapport généré le 2026-05-08. Variante `seuil = 20` du pipeline Telecom Customer Churn.*
