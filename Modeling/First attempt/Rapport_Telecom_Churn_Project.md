# Telecom Customer Churn Prediction — Rapport technique détaillé

> Document de référence pour la rédaction du rapport final.
> Synthèse complète du travail réalisé, des décisions techniques, des résultats et des justifications.

---

## Table des matières

1. [Contexte et objectifs du projet](#1-contexte-et-objectifs-du-projet)
2. [Le dataset](#2-le-dataset)
3. [Étape 1 — Exploration et nettoyage des données (EDA)](#3-étape-1--exploration-et-nettoyage-des-données-eda)
4. [Étape 2 — Feature Engineering](#4-étape-2--feature-engineering)
5. [Étape 3 — Stratégie de modélisation](#5-étape-3--stratégie-de-modélisation)
6. [Niveau 0 — Baselines triviales](#6-niveau-0--baselines-triviales)
7. [Niveau 1 — Modèles linéaires et probabilistes](#7-niveau-1--modèles-linéaires-et-probabilistes)
8. [Niveau 2 — Arbres simples et KNN](#8-niveau-2--arbres-simples-et-knn)
9. [Niveau 3 — Bagging d'arbres](#9-niveau-3--bagging-darbres)
10. [Niveau 4 — Boosting](#10-niveau-4--boosting)
11. [Niveau 5 — Stacking et calibration](#11-niveau-5--stacking-et-calibration)
12. [Synthèse des résultats](#12-synthèse-des-résultats)
13. [Recommandation business](#13-recommandation-business)
14. [Limites et pistes d'amélioration](#14-limites-et-pistes-damélioration)
15. [Annexes techniques](#15-annexes-techniques)

---

## 1. Contexte et objectifs du projet

### 1.1 Définition du churn

Le **churn** (ou *attrition*) désigne le phénomène par lequel un client cesse d'utiliser le service d'un opérateur télécom. C'est un problème de classification binaire : un client va-t-il churner (1) ou rester (0) dans une période donnée (ici, entre 31 et 60 jours après la date d'observation) ?

### 1.2 Pourquoi le churn est un enjeu critique

- **Coût d'acquisition vs coût de rétention** : acquérir un nouveau client coûte 5 à 7 fois plus cher que retenir un client existant.
- **Impact direct sur le revenu** : un taux de churn élevé érode la base de revenus récurrents.
- **Détection précoce = action possible** : identifier les clients à risque avant leur départ permet de déclencher des campagnes de rétention ciblées (offres, réductions, contact commercial).

### 1.3 Objectif du projet

Construire un système prédictif capable d'identifier les clients à fort risque de churn, en optimisant à la fois :
- **La performance prédictive** (ROC-AUC, F1-score)
- **La fiabilité des probabilités** (Brier score)
- **L'interprétabilité** pour permettre des actions ciblées

---

## 2. Le dataset

### 2.1 Caractéristiques

- **Source** : `Telecom_customer churn.csv`
- **Taille initiale** : 100 000 lignes × 100 colonnes
- **Cible** : `churn` (binaire 0/1)
- **Distribution** : classes équilibrées (~50.13% de churneurs) — pas besoin de techniques de rééquilibrage type SMOTE

### 2.2 Variables disponibles

Les 100 colonnes se répartissent en :

| Catégorie | Exemples | Description |
|---|---|---|
| **Usage téléphonique** | `mou_Mean`, `totmou`, `peak_vce_Mean` | Minutes utilisées, peak/off-peak |
| **Revenu** | `rev_Mean`, `totrev`, `avgrev` | Revenus moyens et cumulés |
| **Qualité de service** | `drop_vce_Mean`, `blck_vce_Mean`, `unan_vce_Mean` | Appels droppés/bloqués/non répondus |
| **Dépassements (overage)** | `ovrmou_Mean`, `ovrrev_Mean`, `vceovr_Mean` | Minutes/revenus en dépassement de forfait |
| **Service client** | `custcare_Mean`, `cc_mou_Mean` | Interactions service client |
| **Équipement** | `eqpdays`, `phones`, `models`, `hnd_price` | Âge équipement, prix combiné |
| **Démographie** | `marital`, `income`, `adults`, `numbcars` | Statut marital, revenus, foyer |
| **Géographie** | `area`, `prizm_social_one` | Zone géographique, segment social |
| **Type de client** | `crclscod`, `asl_flag`, `creditcd` | Code crédit, limite, carte bancaire |
| **Tenure** | `months`, `uniqsubs`, `actvsubs` | Ancienneté, abonnements |

---

## 3. Étape 1 — Exploration et nettoyage des données (EDA)

### 3.1 Structure initiale

- **89 133 lignes × 109 colonnes** après lecture (légère pré-déduplication)
- 79 variables numériques
- 21 variables catégorielles
- Cible parfaitement équilibrée (~50/50)

### 3.2 Détection et traitement des valeurs manquantes

**Diagnostic** : 43 colonnes contenaient au moins une valeur manquante, totalisant **342 969 NaN**.

**Stratégie en 4 catégories selon le taux de NaN** :

#### 3.2.1 Variables démographiques avec NaN > 10%

Pour 9 variables (`numbcars`, `lor`, `income`, `adults`, `dwllsize`, `HHstatin`, `ownrent`, `dwlltype`, `infobase`), la stratégie a été :

1. **Création d'une variable indicatrice** `{var}_was_nan` (binaire) avant imputation
2. **Imputation par médiane** (pour les numériques) ou **mode** (pour les catégorielles)

> **Justification** : le fait qu'une donnée soit manquante peut être informatif en soi (ex: un client qui n'a pas renseigné son revenu peut avoir un comportement différent). Le flag `_was_nan` permet de capturer ce signal.

#### 3.2.2 Variables catégorielles avec NaN modérés (3-10%)

Imputation par le **mode** ou par une catégorie 'Unknown' explicite.

#### 3.2.3 Variables `avg6_*` avec NaN

Imputation par proxy depuis `avg3_*` (moyennes plus récentes), puis médiane si encore manquant.

#### 3.2.4 Variables avec faibles NaN (<3%)

Imputation simple par médiane (numérique) ou mode (catégorielle).

**Résultat** : 0 NaN restants après traitement. ✅

### 3.3 Traitement des outliers (approche en 2 temps)

#### 3.3.1 Phase 1 — Suppression des observations multivariées extrêmes

- **Calcul d'un score IQR multivarié** par individu
- Seuil de **15** : suppression des lignes ayant ≥15 features hors IQR
- **10 867 lignes retirées** (10.87% du dataset)

> **Justification** : ces observations sont probablement des erreurs de saisie ou des cas atypiques qui pollueraient l'apprentissage.

#### 3.3.2 Phase 2 — Winsorizing par colonne

Capping des valeurs extrêmes au 1er et 99e percentile, sur **73 colonnes** (les colonnes binaires comme `truck`, `rv`, `forgntvl`, `churn`, et les flags `_was_nan` ont été exclues).

- **414 400 valeurs cappées**
- Préserve la distribution générale tout en limitant l'impact des outliers résiduels

### 3.4 Analyse de corrélation

**Avant nettoyage** : 215 paires de features avec |r| > 0.7
**Après nettoyage** : 179 paires (51 artefacts éliminés)

**Multicolinéarités fortes identifiées** :
- `totcalls ≈ adjqty` (r = 1.0)
- `totmou ≈ adjmou` (r = 1.0)
- `totrev ≈ adjrev` (r = 1.0)
- `plcd_vce_Mean ≈ attempt_Mean ≈ comp_vce_Mean ≈ complete_Mean` (r ≥ 0.98)
- `ovrrev_Mean ≈ vceovr_Mean` (r = 1.0)

> Ces redondances seront traitées au **Niveau Feature Engineering** par un filtre de corrélation intelligent.

### 3.5 Export

- Fichier produit : `clean_data.csv`
- 89 133 lignes × 109 colonnes
- 0 NaN, distributions wienorisées, prêt pour le feature engineering

---

## 4. Étape 2 — Feature Engineering

### 4.1 Approche itérative (v1 → v2)

Une **première version** du feature engineering a été produite, suivie d'une **analyse critique** ayant identifié plusieurs problèmes méthodologiques. Une **version 2 corrigée** a été développée.

### 4.2 Problèmes identifiés dans la v1 et corrections apportées

| # | Problème v1 | Action v2 |
|---|---|---|
| 1 | `AvgMonthlySpend` était un doublon mathématique de `monthly_rev_lifetime` (`totrev / months`) | ❌ Supprimée |
| 2 | `LongTermFlag` (`months ≥ 12`) était redondant avec `TenureGroup` (qui a une catégorie `0_12`) | ❌ Supprimée |
| 3 | `change_mou_relative` divisait `change_mou` (déjà un %) par `mou_Mean` → "relativité de la relativité" | ❌ Supprimée |
| 4 | `change_rev_relative` même problème | ❌ Supprimée |
| 5 | `ServiceCount` mélangeait sémantiquement véhicules (`truck`, `rv`) + caractéristiques téléphone (`dualband`) + carte bancaire (`creditcd`) | ❌ Supprimée |
| 6 | Filtre de corrélation arbitraire (basé sur l'ordre des colonnes) | ✅ Filtre **target-aware** : garde la feature la plus corrélée à `churn` |
| 7 | Liste des features supprimées non affichée | ✅ Tableau de décisions exporté |
| 8 | One-hot sur toutes les catégorielles → explosion sparse (`area` = 19 modalités, `crclscod` = 53 !) | ✅ **Frequency encoding** pour cardinalité > 6 |
| 9 | Distributions skewed laissées en l'état | ✅ **log1p** auto sur features avec |skew| > 1 |
| 10 | `fillna(median)` sur les ratios (introduit du bruit) | ✅ `fillna(0)` (sens métier : pas d'activité = ratio nul) |
| 11 | Aucune validation post-FE | ✅ Section validation : corrélation avec churn |

### 4.3 Features engineered conservées (11)

#### 4.3.1 Intensité d'usage et efficacité

- **`rev_per_min`** = `totrev / totmou` — revenu par minute de communication
- **`avg_call_duration`** = `totmou / totcalls` — durée moyenne d'appel

#### 4.3.2 Pression de dépassement

- **`overage_revenue_ratio`** = `ovrrev_Mean / rev_Mean` — part du revenu dû au dépassement
- **`overage_usage_ratio`** = `ovrmou_Mean / mou_Mean` — part de l'usage en dépassement

#### 4.3.3 Qualité de service

- **`drop_block_rate`** = `drop_blk_Mean / attempt_Mean` — taux d'échec d'appel
- **`custcare_per_min`** = `custcare_Mean / mou_Mean` — fréquence service client / minute

#### 4.3.4 Valeur sur la durée de vie

- **`monthly_rev_lifetime`** = `totrev / months` — revenu moyen mensuel sur tenure
- **`monthly_usage_lifetime`** = `totmou / months` — usage moyen mensuel sur tenure

#### 4.3.5 Complexité d'équipement et de compte

- **`models_per_phone`** = `models / phones` — diversité d'équipement
- **`inactive_sub_ratio`** = `(uniqsubs - actvsubs) / uniqsubs` — proportion d'abonnements inactifs

#### 4.3.6 Tenure

- **`TenureGroup`** : binning de `months` en 4 groupes ('0_12', '12_24', '24_36', '36_plus')

### 4.4 Encodage des variables catégorielles — stratégie hybride

#### 4.4.1 Frequency encoding (cardinalité > 6)

5 variables encodées par fréquence relative dans le dataset :

| Variable | Cardinalité | Économie de colonnes |
|---|---|---|
| `crclscod` | 53 modalités | 52 colonnes économisées |
| `area` | 19 modalités | 18 colonnes économisées |
| `ethnic` | 17 modalités | 16 colonnes économisées |
| `dwllsize` | 16 modalités | 15 colonnes économisées |
| `HHstatin` | 7 modalités | 6 colonnes économisées |

> **Justification** : pour les variables à haute cardinalité, le one-hot crée des colonnes très sparses et bruitées qui dégradent les modèles linéaires. Le frequency encoding préserve l'information de fréquence dans une seule colonne dense.

> **Anti-leakage** : les fréquences sont calculées **avant** le split train/test, mais les mappings sont sauvegardés dans le metadata JSON pour pouvoir être appliqués cohéremment au test.

#### 4.4.2 One-hot encoding (cardinalité ≤ 6)

17 variables encodées avec `drop_first=True` pour éviter la multicolinéarité parfaite :
`marital`, `prizm_social_one`, `TenureGroup`, `dualband`, `new_cell`, `dwlltype`, `ownrent`, `hnd_webcap`, `infobase`, `refurb_new`, `asl_flag`, `kid0_2`, `kid3_5`, `kid6_10`, `kid11_15`, `kid16_17`, `creditcd`.

### 4.5 Réduction de l'asymétrie via log1p

- **40 features** avec |skew| > 1 et valeurs ≥ 0 ont été transformées par `log1p(x) = log(1+x)`
- Concerne notamment les features de comptage (`totcalls`, `phones`), d'usage (`mou_*`), de qualité (`drop_*`, `blck_*`)
- **Skew moyen avant** : ~3.5 → **après** : ~0.8

> **Justification** : les modèles linéaires (LogReg, LDA, NB) supposent des distributions plutôt symétriques. log1p stabilise la variance et améliore l'interprétabilité des coefficients.

### 4.6 Filtre de corrélation intelligent (target-aware)

Algorithme :

```
Pour chaque paire (i, j) avec |corr(i, j)| > 0.95 :
    - Calculer corr(i, churn) et corr(j, churn)
    - Garder celle qui est la plus corrélée à churn
    - Supprimer l'autre
    - Logger la décision
```

**18 features supprimées**, principalement les redondances identifiées à l'EDA :

| Cluster d'origine | Supprimées |
|---|---|
| Billing duplicates (tot* ≈ adj*) | `adjrev`, `adjmou`, `adjqty` |
| Calls cluster | `plcd_vce_Mean`, `attempt_Mean`, `comp_vce_Mean` |
| Overage cluster | `ovrmou_Mean`, `ovrrev_Mean` |
| Derived calls | `recv_vce_Mean`, `owylis_vce_Mean`, `cc_mou_Mean`, `inonemin_Mean`, `avg3mou` |
| OHE redundants | `hnd_webcap_WCMB`, `ownrent_Unknown`, `dwlltype_Unknown`, `infobase_Unknown` |
| NaN flags redundants | `adults_was_nan` |

### 4.7 Validation des features engineered

Vérification de la corrélation des nouvelles features avec `churn` :
- Top 20 global : plusieurs features engineered y figurent
- Notamment `monthly_rev_lifetime`, `monthly_usage_lifetime`, `TenureGroup_*`

### 4.8 Résultat final

**Dataset final** : `feature_engineered_data_v2.csv`
- **89 133 lignes × 116 colonnes** (115 features + churn)
- 0 NaN, toutes colonnes numériques
- Frequency encoding maps sauvegardés dans `feature_engineering_v2_metadata.json`

---

## 5. Étape 3 — Stratégie de modélisation

### 5.1 Approche : Incremental Complexity (Complexity Ladder)

Plutôt que de tester directement un XGBoost avec tuning agressif, l'approche pédagogique et méthodologiquement saine consiste à **augmenter la complexité progressivement** :

```
Niveau 0 : Baselines triviales (Dummy)
Niveau 1 : Modèles linéaires (LogReg, NB, LDA)
Niveau 2 : Arbres simples + distance (DecisionTree, KNN)
Niveau 3 : Bagging (RandomForest, ExtraTrees)
Niveau 4 : Boosting (GradientBoosting, XGBoost, LightGBM)
Niveau 5 : Stacking + Calibration
```

**Avantages** de cette approche :

1. **Établir un plancher** : si un modèle complexe ne bat pas un baseline simple, c'est le signe d'un bug, pas d'un problème dur.
2. **Justifier la complexité** : un XGBoost qui ne fait que +1% vs une LogReg ne vaut pas la perte d'interprétabilité.
3. **Construire l'intuition** : voir où chaque famille bloque révèle la nature du problème (linéaire ? non-linéaire ? interactions ?)
4. **Sécurité MLOps** : un baseline simple est facile à mettre en production et à monitorer.

### 5.2 Setup commun

#### 5.2.1 Split train/test
- **Stratifié** sur `churn` (sécurité même si déjà ~50/50)
- **80% train / 20% test**
- `random_state=42` (reproductibilité absolue)
- **Train** : 71 306 lignes
- **Test** : 17 827 lignes (jamais touché jusqu'à l'évaluation finale)

#### 5.2.2 Métriques suivies

| Métrique | Pourquoi |
|---|---|
| **ROC-AUC** | Métrique principale — capacité de ranking |
| **F1-score** | Compromis precision/recall sur la classe churn |
| **Precision** | "Si je cible un churneur, à quel point j'ai raison ?" |
| **Recall** | "Quelle proportion de churneurs j'attrape ?" |
| **Accuracy** | Informative car classes équilibrées |
| **Brier score** | Calibration des probabilités |
| **Average Precision** | Robuste face aux déséquilibres |

#### 5.2.3 Cross-validation
- **StratifiedKFold(n_splits=5, shuffle=True, random_state=42)**
- Pipeline sklearn pour le scaling : `fit_transform` sur train fold, `transform` sur val fold → **zéro fuite**

#### 5.2.4 Critères de validation à chaque niveau

Chaque modèle doit satisfaire :
- **CV ROC-AUC** > 0.55 (significativement au-dessus du hasard)
- **CV F1** > 0.55
- **std(CV ROC-AUC)** < 0.02 (stabilité)
- **Overfit gap** (train-val AUC) < 0.05 (Niveaux 1-3) ou < 0.10 (Niveau 4+)

### 5.3 Module utilitaire partagé : `modeling_utils.py`

Pour éviter la duplication de code entre les 6 notebooks, un module Python centralisé contient :

- `get_train_test_split()` — split figé, identique partout
- `evaluate_cv()` — CV 5-fold + 6 métriques + détection d'overfit
- `evaluate_test()` — évaluation hold-out avec Brier score
- `find_optimal_threshold()` — threshold tuning F1
- `save_result()` / `load_results()` — tableau cumulé `modeling_results.csv`
- `save_model()` / `load_model()` — pickle dans `models/`
- `plot_evaluation_summary()` — ROC + PR + Confusion Matrix

### 5.4 Tuning hyperparamètres — approche en 2 phases

À chaque niveau, le tuning suit le schéma :

1. **RandomizedSearchCV (~50 essais)** sur des distributions log-uniform / uniform
   - Exploration large de l'espace
   - Identification rapide de la zone "intéressante"

2. **GridSearchCV local** autour du meilleur point
   - Affinage précis
   - Combinaison de quelques valeurs autour de l'optimum trouvé

3. **Métrique de tuning** : `roc_auc` (cohérent avec la métrique principale)

---

## 6. Niveau 0 — Baselines triviales

### 6.1 Objectif

Établir un **plancher de performance** que tous les modèles plus complexes devront battre. Si un modèle sophistiqué ne bat pas un DummyClassifier, c'est le signe d'un **bug** (data leakage, problème mal posé, target inversée).

### 6.2 Modèles testés

3 stratégies de `DummyClassifier` :

| Stratégie | Comportement |
|---|---|
| `most_frequent` | Prédit toujours la classe majoritaire |
| `stratified` | Tire au hasard selon la distribution des classes |
| `uniform` | Tire 50/50 indépendamment des données |

### 6.3 Résultats

| Stratégie | CV ROC-AUC | CV F1 | Test ROC-AUC | Test F1 | Brier |
|---|---|---|---|---|---|
| `most_frequent` | 0.5000 ± 0.000 | 0.6678 | 0.5000 | 0.6678 | 0.4987 |
| `stratified` | 0.4974 ± 0.004 | 0.5020 | 0.4983 | 0.5010 | 0.5017 |
| `uniform` | 0.5000 ± 0.000 | 0.4985 | 0.5000 | 0.6678 | 0.2500 |

### 6.4 Observations clés

1. **ROC-AUC = 0.50 confirmé** : aucune capacité discriminative — c'est notre plancher.
2. **F1 trompeur** : le `most_frequent` atteint 0.6678 en F1 simplement parce que `churn=1` est légèrement majoritaire (50.13%) → en prédisant tout 1, on a Recall=1 et Precision=0.50, soit F1=0.67.
3. **Conclusion** : pour ce projet, **ROC-AUC est plus fiable que F1** comme métrique principale.
4. **Brier de 0.25** pour `uniform` : statistiquement, c'est la meilleure prédiction "ignorante" pour des classes équilibrées.

---

## 7. Niveau 1 — Modèles linéaires et probabilistes

### 7.1 Objectif

Construire le **premier vrai baseline** d'apprentissage et établir une **interprétabilité forte** via les coefficients.

### 7.2 Modèles testés (5)

| Modèle | Régularisation | Caractéristique |
|---|---|---|
| **Logistic Regression L2** (Ridge) | `C` à tuner | Référence universelle |
| **Logistic Regression L1** (Lasso) | `C` | Sélection automatique de features |
| **Logistic Regression ElasticNet** | `C`, `l1_ratio` | Compromis L1+L2 |
| **Gaussian Naive Bayes** | `var_smoothing` | Hypothèse d'indépendance |
| **Linear Discriminant Analysis** | `shrinkage` | Hypothèse de normalité |

### 7.3 Pipeline

Tous les modèles linéaires sont enveloppés dans un `Pipeline` sklearn :

```
StandardScaler → Modèle
```

→ Le scaling est calculé fold par fold pendant la CV (zéro fuite).

### 7.4 Résultats

| Rang | Modèle | CV ROC-AUC | CV F1 | Test ROC-AUC | Test F1 | Brier |
|---|---|---|---|---|---|---|
| 🥇 | LogReg L1 | 0.6451 ± 0.006 | 0.6130 | 0.6527 | 0.6175 | 0.2324 |
| 🥈 | LogReg L2 | 0.6451 ± 0.006 | 0.6131 | 0.6527 | 0.6172 | 0.2324 |
| 🥉 | LogReg ElasticNet | 0.6451 ± 0.006 | 0.6130 | 0.6527 | 0.6172 | 0.2324 |
| 4 | LDA | 0.6439 ± 0.006 | 0.6111 | 0.6519 | 0.6174 | 0.2326 |
| 5 | GaussianNB | 0.5890 ± 0.008 | 0.5978 | 0.5927 | 0.5995 | 0.3150 |

### 7.5 Observations

1. **L1, L2 et ElasticNet sont à égalité parfaite** : signe que la régularisation n'a pas grand chose à faire (les `C` optimaux sont élevés). Cela confirme que le feature engineering a déjà bien nettoyé les redondances.

2. **Sparsité L1** : 14/115 features annulées (12% de sparsité modeste).

3. **NB en retrait (-5 points AUC)** : exactement attendu — l'hypothèse d'indépendance est trop violée.

4. **AUC plafonné à ~0.65** : **moyen pour du churn télécom** (benchmarks littérature : 0.70-0.85). Trois hypothèses :
   - Problème intrinsèquement non-linéaire → les niveaux suivants vont nous le dire
   - Churn partiellement aléatoire (déménagements, mariages...)
   - Possible feature manquante critique (offres concurrentes)

5. **Threshold optimal très bas (~0.35)** : pour maximiser F1, on accepte de sur-cibler (Recall = 93%, Precision = 53%).

### 7.6 Top features identifiées (interprétabilité)

D'après les coefficients de la LogReg L1 (sur features standardisées, donc comparables) :

**Augmentent la probabilité de churn** :
- `eqpdays` : ancienneté de l'équipement (+) → équipement vieux = churn (intuition métier classique ✅)
- `totcalls` : nombre total d'appels (+) → effet de saturation
- `avg_call_duration` (+) : appels longs = potentiellement clients qui appellent service client / concurrents
- `change_mou` (+) : variation positive d'usage parfois précédant un churn

**Diminuent la probabilité de churn** :
- `monthly_usage_lifetime` (−) : plus d'usage moyen = clients engagés
- `months` (−) : ancienneté = fidélité
- `TenureGroup_12_24`, `TenureGroup_24_36` (−) : confirment l'effet de fidélité
- `monthly_rev_lifetime` (−) : revenus stables = engagement

### 7.7 Conclusion Niveau 1

✅ **Plancher dépassé largement** (+0.145 AUC vs Dummy)
✅ **Signal présent dans les données** : le pipeline est sain
⚠️ **Performance limitée** à 0.6451 — il faut explorer la non-linéarité

---

## 8. Niveau 2 — Arbres simples et KNN

### 8.1 Objectif

**Test diagnostique** : si DecisionTree bat significativement la LogReg, c'est que les **interactions** entre features sont importantes → les ensembles vont apporter beaucoup au Niveau 3.

### 8.2 Modèles testés

| Modèle | Force | Faiblesse |
|---|---|---|
| **DecisionTree** | Capture interactions, interprétable | Sur-apprentissage |
| **KNN** | Aucun a priori paramétrique | ⚠️ Lent, malédiction de la dimensionnalité (115 features !) |
| **KNN + PCA(30)** | Test : la réduction de dim aide-t-elle ? | Perte d'information |

### 8.3 Stratégie KNN spéciale

Avec 71k lignes × 115 features, KNN est très coûteux (O(n²) en distance). Stratégie adoptée :

1. **Sous-échantillon de 15 000 lignes** stratifié pour le tuning
2. **CV 3-fold** sur le sample (au lieu de 5)
3. **Évaluation finale CV 5-fold sur le full train** avec les meilleurs hyperparamètres

### 8.4 Résultats

| Modèle | CV ROC-AUC | Test ROC-AUC | Profondeur | Features actives |
|---|---|---|---|---|
| **DecisionTree** | **0.6528** ± 0.003 | 0.6491 | 11 | 27/115 |
| KNN | 0.6209 ± 0.006 | 0.6291 | n/a | n/a |
| KNN_PCA30 | 0.6053 ± 0.005 | 0.6133 | n/a | n/a |

### 8.5 Diagnostic interactions

**Gain (DT - L1) = +0.0077** → **🟡 zone ambiguë**

> Le Decision Tree bat la LogReg, mais de façon **modeste**. Quelques interactions exploitables, mais le problème reste **majoritairement linéaire**.

### 8.6 Pourquoi KNN performe moins bien que LogReg

1. **Malédiction de la dimensionnalité confirmée** : `n_neighbors=108` (énorme) → le KNN converge vers une approximation de la moyenne globale.
2. **PCA n'a pas aidé** : KNN_PCA30 = 0.6053 (encore pire). Les 30 composantes capturent 75% de variance → on perd 25% du signal qui est probablement distribué.
3. Le tuning a choisi `manhattan` + `uniform` → encore un signe que le KNN "abandonne".

### 8.7 Conclusion Niveau 2

- **DecisionTree devient le nouveau leader** (+0.008 vs LogReg)
- **Stabilité CV exceptionnelle** : std = 0.003 (la plus stable du tableau)
- **Sparsité confirme le top features** : 27/115 features utilisées par l'arbre
- **Threshold optimal DT (0.33)** : F1 passe de 0.6307 → 0.6848

---

## 9. Niveau 3 — Bagging d'arbres

### 9.1 Objectif

Réduire la **variance** du Decision Tree en faisant un **vote** de centaines d'arbres entraînés sur des sous-échantillons bootstrappés (bagging).

### 9.2 Modèles testés

| Modèle | Différence clé |
|---|---|
| **RandomForest** | Bootstrap + sous-échantillonnage de features par split |
| **ExtraTrees** | Splits **aléatoires** + pas de bootstrap par défaut |

### 9.3 Hyperparamètres tunés

`n_estimators`, `max_depth`, `max_features`, `min_samples_split`, `min_samples_leaf`, `criterion`, `bootstrap` (pour ET).

**Meilleurs hyperparams trouvés pour RandomForest** :
- `n_estimators=687`, `max_depth=20`, `min_samples_leaf=7`
- `max_features=0.241`, `criterion='entropy'`, `bootstrap=True`

### 9.4 Résultats

| Modèle | CV ROC-AUC | CV F1 | Test ROC-AUC | Test F1 | Brier | Overfit gap |
|---|---|---|---|---|---|---|
| **RandomForest** | **0.6864** ± 0.004 | **0.6516** | **0.6878** | **0.6496** | 0.2233 | ⚠️ +0.275 |
| ExtraTrees | 0.6795 ± 0.006 | 0.6485 | 0.6814 | 0.6469 | 0.2258 | ⚠️ +0.302 |

### 9.5 Observations clés

#### 9.5.1 Saut net en performance 🚀

```
Niveau 1 (LogReg L1)    : 0.6451
Niveau 2 (DecisionTree) : 0.6528 (+0.008)
Niveau 3 (RandomForest) : 0.6864 (+0.034)  ← saut majeur
```

→ **+4.1% de gain vs LogReg** : les interactions sont vraiment importantes.

#### 9.5.2 Diagnostic ensembles

**Gain (RF - DT) = +0.0336** → **🟢 ZONE VERTE**

> Les ensembles APPORTENT UN GAIN SIGNIFICATIF
> → le boosting (Niveau 4) va probablement EXPLOSER

#### 9.5.3 OOB score (gratuit)

Avec `bootstrap=True`, l'OOB accuracy = 0.6320 — alternative gratuite à la CV pour le monitoring en production.

#### 9.5.4 Top features cohérentes RF vs L1

**10 features sur 20 sont communes** entre RF et LogReg L1 → **signal robuste sur ces variables**.

#### 9.5.5 Le seul vrai souci : Overfitting massif

| Modèle | CV train AUC | CV val AUC | Gap |
|---|---|---|---|
| LogReg L1 | 0.6494 | 0.6451 | +0.004 ✅ |
| DecisionTree | 0.6761 | 0.6528 | +0.023 ✅ |
| **RandomForest** | **0.9617** | **0.6864** | **+0.275** ⚠️ |
| **ExtraTrees** | **0.9815** | **0.6795** | **+0.302** ⚠️ |

**Lecture** : les arbres mémorisent quasi-parfaitement le train (AUC ≈ 0.96-0.98), mais grâce au **bagging**, l'erreur de variance est moyennée. Pas problématique en soi tant que la val score reste stable, mais à surveiller au Niveau 4.

### 9.6 Threshold optimal RandomForest

```
Seuil 0.50 → F1 = 0.6496, Recall ≈ 68%
Seuil 0.40 → F1 = 0.6916, Recall = 88.7%, Precision = 56.7%
```

---

## 10. Niveau 4 — Boosting

### 10.1 Objectif

Le **niveau le plus important**. Le boosting est le **standard de facto** sur les données tabulaires. Vu le 🟢 du Niveau 3, ces modèles devraient donner les meilleurs résultats.

### 10.2 Différence fondamentale avec le bagging

| Aspect | Bagging (Niveau 3) | Boosting (Niveau 4) |
|---|---|---|
| Mode d'entraînement | Parallèle | Séquentiel |
| Objectif | Réduire **variance** | Réduire **biais** |
| Chaque arbre | Indépendant | Corrige les erreurs des précédents |

### 10.3 Modèles testés

| Modèle | Spécificité |
|---|---|
| **GradientBoostingClassifier** (sklearn) | Référence stable, sans early stopping facile |
| **XGBoost** ⭐ | Régularisation L1+L2 + early stopping natif |
| **LightGBM** ⭐ | Histogram-based, leaf-wise growth, plus rapide |

### 10.4 Early stopping (XGB et LGB)

Avant le tuning massif, un train/eval split (15% pour eval) permet d'identifier le bon `n_estimators` :

- **XGBoost** : best iteration = 425
- **LightGBM** : best iteration = 353

→ Cette borne sert ensuite de plafond pour le tuning, évitant de gaspiller du calcul sur des arbres qui sur-apprennent.

### 10.5 Résultats

| Modèle | CV ROC-AUC | CV F1 | Test ROC-AUC | Test F1 | Brier | Overfit gap | Temps CV |
|---|---|---|---|---|---|---|---|
| **LightGBM** | **0.6974** ± 0.007 | 0.6499 | **0.7020** | **0.6547** | **0.2187** | +0.186 | 36s |
| XGBoost | 0.6973 ± 0.006 | 0.6500 | 0.6996 | 0.6517 | 0.2193 | +0.223 | 15s |
| GradientBoosting | 0.6968 ± 0.005 | 0.6510 | 0.6993 | 0.6543 | 0.2195 | +0.160 | 248s |

### 10.6 Observations

#### 10.6.1 Plafond des 0.70 atteint ✅

LightGBM est le premier modèle à dépasser 0.70 en test ROC-AUC.

#### 10.6.2 Les 3 boosters convergent

Différences < 0.001 entre les 3 → on a touché un **plafond statistique** plus qu'un plafond de configuration.

#### 10.6.3 Early stopping a réduit l'overfit

Comparaison Niveau 3 → Niveau 4 :
- RandomForest : gap = +0.275
- LightGBM : gap = +0.186 (réduction de ~32%)

#### 10.6.4 Top features XGB vs LGB

**Seulement 35% de chevauchement** dans le top 20 — étonnamment faible.

> **Interprétation** : LightGBM (leaf-wise) explore plus profondément certaines branches → trouve des features secondaires. Les deux modèles convergent en performance mais via des chemins différents → potentiel pour le stacking.

#### 10.6.5 SHAP values

Calculées sur le meilleur modèle, elles confirment la cohérence des top features identifiées par LogReg L1 et RandomForest. Les 5 features les plus impactantes sont systématiquement liées à : `eqpdays`, `months`, `change_mou`, `monthly_usage_lifetime`, `mou_Mean`.

### 10.7 Threshold tuning LightGBM

```
Seuil 0.50 → F1 = 0.6547
Seuil 0.37 → F1 = 0.6954 (+6.1 pts)
```

### 10.8 Verdict du diagnostic Niveau 4

**Gain (LightGBM - RF) = +0.0111** → **🟡 zone modérée**

> Boosting et bagging sont **équivalents en pratique** sur ce dataset. Arbitrage entre simplicité (RF) et performance marginale (LGB).

---

## 11. Niveau 5 — Stacking et calibration

### 11.1 Objectif

Trois objectifs :
1. **Stacking** : combiner les meilleurs modèles via un meta-learner
2. **Calibration** : améliorer la fiabilité des probabilités
3. **Synthèse finale** + recommandation business

### 11.2 Stacking — configuration

**Base models (4)** :
- `LogReg L1` (Niveau 1) — modèle linéaire diversifiant
- `RandomForest` (Niveau 3) — bagging
- `LightGBM` (Niveau 4) — boosting champion
- `XGBoost` (Niveau 4) — second boosting

**Meta-learner** : `LogisticRegression` simple (apprend des poids linéaires sur les sorties des 4 base models)

**CV interne** : 5-fold pour générer les meta-features sans fuite.

### 11.3 Calibration — méthodes testées

| Méthode | Principe | Avantage |
|---|---|---|
| **Platt scaling** (sigmoid) | Suppose une déformation sigmoïde | Paramétrique, robuste |
| **Isotonic regression** | Non-paramétrique | Plus flexible |

**Note technique** : avec sklearn 1.7+, `CalibratedClassifierCV` ne supporte plus `cv='prefit'`. La calibration utilise donc une CV 3-fold qui re-entraîne le base estimator en interne.

### 11.4 Résultats Niveau 5

| Modèle | CV ROC-AUC | CV F1 | Test ROC-AUC | Test F1 | Brier |
|---|---|---|---|---|---|
| **LGB_calibrated_sigmoid** | **0.6989** ± 0.006 | 0.6519 | 0.7019 | 0.6555 | **0.2188** |
| LGB_calibrated_isotonic | 0.6988 ± 0.006 | 0.6554 | 0.7022 | 0.6570 | **0.2187** |
| Stacking | 0.6985 ± 0.006 | 0.6523 | 0.7028 | 0.6542 | 0.2185 |

### 11.5 Observations critiques

#### 11.5.1 Le stacking est décevant

```
Stacking      : 0.6985 (CV)
LightGBM seul : 0.6974 (CV)
Gain          : +0.0011  ← négligeable
Coût          : 2070s vs 37s = 56× plus lent
```

**Pourquoi ?** Les 4 base models capturent **les mêmes signaux** → la diversité espérée n'existe pas vraiment sur ce dataset.

#### 11.5.2 Poids du meta-learner

Le meta-learner a appris à pondérer ainsi :
- Les boosters (XGB + LGB) dominent
- LogReg et RF apportent une contribution mineure mais positive

#### 11.5.3 Calibration : un gain marginal sur l'AUC mais utile pour les probabilités

- Brier quasi inchangé : la calibration n'a pas drastiquement amélioré la fiabilité (LightGBM était déjà OK)
- AUC légèrement améliorée : effet secondaire bénéfique du lissage sigmoid
- **Probabilités utilisables maintenant** pour le scoring business multi-seuils

---

## 12. Synthèse des résultats

### 12.1 Classement final — top 10

| Rang | Modèle | N | CV AUC | CV F1 | Test AUC | Test F1 | Brier |
|---|---|---|---|---|---|---|---|
| 🥇 | LGB_calibrated_sigmoid | 5 | 0.6989 | 0.6519 | 0.7019 | 0.6555 | 0.2188 |
| 🥈 | LGB_calibrated_isotonic | 5 | 0.6988 | 0.6554 | 0.7022 | 0.6570 | 0.2187 |
| 🥉 | Stacking | 5 | 0.6985 | 0.6523 | 0.7028 | 0.6542 | 0.2185 |
| 4 | LightGBM | 4 | 0.6974 | 0.6499 | 0.7020 | 0.6547 | 0.2187 |
| 5 | XGBoost | 4 | 0.6973 | 0.6500 | 0.6996 | 0.6517 | 0.2193 |
| 6 | GradientBoosting | 4 | 0.6968 | 0.6510 | 0.6993 | 0.6543 | 0.2195 |
| 7 | RandomForest | 3 | 0.6864 | 0.6516 | 0.6878 | 0.6496 | 0.2233 |
| 8 | ExtraTrees | 3 | 0.6795 | 0.6485 | 0.6814 | 0.6469 | 0.2258 |
| 9 | DecisionTree | 2 | 0.6528 | 0.6281 | 0.6491 | 0.6307 | 0.2323 |
| 10 | LogReg L1 | 1 | 0.6451 | 0.6130 | 0.6527 | 0.6175 | 0.2324 |

### 12.2 Évolution des performances par niveau

```
Niveau 0 : 0.5000  (Dummy)            ← plancher
Niveau 1 : 0.6451  (LogReg L1)        +0.145  ← saut majeur
Niveau 2 : 0.6528  (DecisionTree)     +0.008  ← interactions modestes
Niveau 3 : 0.6864  (RandomForest)     +0.034  ← bagging paye
Niveau 4 : 0.6974  (LightGBM)         +0.011  ← boosting paye un peu
Niveau 5 : 0.6989  (LGB calibré)      +0.0015 ← plafond atteint

Gain total : +0.199 vs hasard pur
Plafond observé : ~0.70 AUC
```

### 12.3 Lessons learned

1. **L'incremental complexity approach a porté ses fruits** : on a construit l'intuition niveau par niveau, validé que le pipeline n'avait pas de bug, et identifié exactement le moment où la complexité cesse de payer.

2. **Le saut Niveau 1 → 3 (+0.04)** confirme que **les interactions étaient importantes** dans les données → c'est ce qui a justifié le passage au boosting.

3. **Le plafond ~0.70 AUC** est probablement un **plafond intrinsèque** du dataset : le churn dépend en partie de facteurs hors-données (concurrents, événements personnels, marketing externe non capturé).

4. **LogReg = 92% de la performance de LightGBM**, mais avec **100% d'interprétabilité**. En pratique, beaucoup d'entreprises choisiraient LogReg pour cette raison de gouvernance/réglementation.

5. **Le stacking apporte peu** sur ce dataset (~+0.002 AUC) car les boosters convergent déjà. Pas toujours rentable en production.

6. **La calibration améliore la fiabilité des probabilités** mais ne change pas drastiquement le ranking — utile uniquement si les probas elles-mêmes sont consommées par le métier.

---

## 13. Recommandation business

### 13.1 Comparaison des options de déploiement

| Modèle | Performance | Interprétabilité | Vitesse inférence | Calibration | Use case principal |
|---|---|---|---|---|---|
| **LogReg L1** | ⚠️ 0.6451 | 🟢 Excellente | 🟢 <1ms | 🟢 Bonne | MVP, audit réglementaire |
| **RandomForest** | 🟡 0.6864 | 🟡 Moyenne | 🟡 ~10ms | 🟡 OK | Production simple, sans boosting |
| **LightGBM** | 🟢 0.6974 | 🔴 Faible (sauf SHAP) | 🟢 ~5ms | 🟡 OK | Production performance |
| **LGB calibré (sigmoid)** | 🟢 0.6989 | 🔴 Faible | 🟢 ~5ms | 🟢 Excellente | Scoring multi-seuils business |
| **Stacking** | 🟢 0.6989 | 🔴 Très faible | 🔴 ~50ms | 🟢 Bonne | Compétitions, batch offline |

### 13.2 Recommandation

> **🥇 LightGBM** comme modèle de production principal.
>
> **Justifications** :
> - Performance quasi équivalente au champion calibré (différence de 0.002 AUC, statistiquement insignifiante)
> - Plus simple : un seul modèle, sans la complexité supplémentaire de la calibration ou du stacking
> - Vitesse d'inférence excellente (~5ms), compatible avec du temps réel
> - Brier score acceptable (0.2187) pour la plupart des usages
>
> **Plan B : LogReg L1**
> - Pour les besoins **réglementaires** ou **d'audit** (interprétabilité maximale via les coefficients)
> - Pour un **MVP rapide** ou un système **monitoring continu**
>
> **Si calibration nécessaire : LGB_calibrated_sigmoid**
> - Dès que la décision business utilise plusieurs seuils de probabilité (ex: priorité haute si P > 0.7, moyenne si P > 0.5)
> - Les probabilités sont alors fiables (cf. calibration plot)

### 13.3 Conditions opérationnelles recommandées

| Aspect | Recommandation |
|---|---|
| **Seuil de décision** | Utiliser le seuil optimal **0.37** (au lieu de 0.5 par défaut) pour maximiser F1 et capter ~91% des futurs churneurs |
| **Monitoring** | Tracker quotidiennement : ROC-AUC, Brier, distribution des probas prédites |
| **Re-training** | Trimestriel (le comportement client évolue) ou déclenché par dérive |
| **Top features à surveiller** | `eqpdays`, `months`, `change_mou`, `monthly_usage_lifetime`, `mou_Mean` |
| **Intégration business** | Liste des top X% clients à risque générée hebdomadairement → envoi vers le CRM pour campagnes |

### 13.4 Modèle final exporté

- **Champion** : `LGB_calibrated_sigmoid`
- **Fichier** : `models/CHAMPION_FINAL.pkl`
- **Métadonnées** : `production_model_metadata.json` contient :
  - Hyperparamètres
  - Seuil optimal
  - Liste exhaustive des 115 features attendues en entrée
  - Mappings de frequency encoding
  - Métriques de performance

---

## 14. Limites et pistes d'amélioration

### 14.1 Limites identifiées

#### 14.1.1 Plafond de performance ~0.70 AUC

Au-delà, on tape probablement les **limites intrinsèques** du dataset :
- Le churn dépend de facteurs **non observables** dans les données (concurrents, événements personnels, marketing externe)
- Une part irréductible d'aléatoire humain

#### 14.1.2 Overfitting persistant des modèles à arbres

Même avec early stopping, les boosters montrent un gap train-val de +0.15 à +0.20 sur ROC-AUC. C'est acceptable en pratique (la val score reste stable), mais signifie que :
- Les modèles mémorisent partiellement le bruit du train
- Les probabilités extrêmes peuvent être moins fiables

#### 14.1.3 Diversité limitée entre modèles

Le stacking n'a apporté que +0.002 AUC car LogReg, RF, LightGBM et XGBoost capturent les mêmes signaux. Pas de gain à combiner ce qui se ressemble.

#### 14.1.4 Pas de validation temporelle

Le split est aléatoire stratifié. Or, le churn est par nature **temporel** : un modèle entraîné sur des clients de 2024 peut ne pas généraliser à des clients de 2026 (évolution des comportements, nouveaux produits, etc.).

### 14.2 Pistes d'amélioration

#### 14.2.1 Données

- **Données temporelles** : historique mensuel des clients (séries chronologiques) au lieu d'un snapshot → permettrait des modèles RNN/LSTM ou Transformers tabulaires
- **Données externes** : signaux concurrence (offres, prix, parts de marché par région), événements de vie (déménagement, mariage)
- **Données non structurées** : transcriptions appels service client, sentiment NPS

#### 14.2.2 Modélisation

- **Validation temporelle** (TimeSeriesSplit au lieu de StratifiedKFold) si on a des dates
- **Causal inference** : aller au-delà de la prédiction pour comprendre **pourquoi** un client va churner → permettrait des interventions ciblées et mesurables
- **Modèles d'uplift** : prédire l'efficacité d'une action de rétention plutôt que la probabilité de churn brute
- **Deep learning tabulaire** (TabNet, FT-Transformer) : potentiel marginal mais à tester

#### 14.2.3 Production

- **A/B testing** : valider que les actions de rétention basées sur le modèle ont un vrai impact business mesuré (ROI, taux de conversion)
- **Monitoring de dérive** : alertes automatiques si la distribution des features ou des prédictions change
- **Retraining automatisé** : pipeline MLOps avec triggers basés sur la dérive ou la perte de performance

---

## 15. Annexes techniques

### 15.1 Reproductibilité

- **`random_state=42`** systématiquement utilisé partout
- **Splits figés** : `get_train_test_split()` retourne toujours le même split
- **Versions** :
  - Python 3.10.10
  - scikit-learn 1.7.2
  - XGBoost 3.2.0
  - LightGBM 4.6.0
  - SHAP 0.49.1

### 15.3 Métadonnées du champion (extrait)

```json
{
  "champion_model":      "LGB_calibrated_sigmoid",
  "cv_roc_auc":          0.6989,
  "test_roc_auc":        0.7019,
  "test_f1":             0.6555,
  "test_brier":          0.2188,
  "optimal_threshold":   0.3562,
  "f1_at_optimal_thr":   0.6970,
  "n_features":          115,
  "training_size":       71306,
  "test_size":           17827,
  "churn_rate_train":    0.5013
}
```

### 15.3 Ressources de calcul

Temps total estimé d'exécution complète du pipeline (sur MacBook Air M-1) :

| Étape | Temps approximatif |
|---|---|
| EDA | 5-10 min |
| Feature Engineering v2 | 2-3 min |
| Niveau 0 | <1 min |
| Niveau 1 | 30-45 min |
| Niveau 2 | 30-50 min |
| Niveau 3 | 60-105 min |
| Niveau 4 | 60-105 min |
| Niveau 5 | 60-105 min |
| **Total** | **~5h - 7h** |

---

## Conclusion

Ce projet a démontré, à travers une approche méthodologique rigoureuse de **Complexity Ladder**, que :

1. **Le feature engineering soigné** (v1 → v2 corrigée) est aussi important que le choix du modèle
2. **Les modèles linéaires capturent déjà 92%** de la performance accessible
3. **Le boosting apporte un gain réel** mais marginal sur ce dataset
4. **Le stacking n'est pas toujours rentable** — il faut justifier la complexité
5. **La calibration des probabilités** est un levier sous-utilisé mais utile pour le scoring business

Le **modèle final déployable** atteint un **ROC-AUC de 0.70** avec des **probabilités calibrées**, prêt pour une intégration en production avec un seuil business optimisé à 0.37.

Le projet livre un **pipeline reproductible**, **17 modèles benchmarkés**, et une **recommandation business documentée** prête pour la décision de déploiement.

---

*Document généré pour servir de support à la rédaction du rapport final.*
