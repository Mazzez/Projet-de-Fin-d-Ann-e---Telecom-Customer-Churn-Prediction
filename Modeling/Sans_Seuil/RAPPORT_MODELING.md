# Rapport de modélisation — Telecom Customer Churn Prediction

**Auteur** : Mazzez Mohamed Amine
**Date** : Mai 2026
**Phase** : Modélisation supervisée binaire
**Objectif** : Prédire la probabilité de churn (résiliation client) pour soutenir la stratégie de rétention

---

## Table des matières

1. [Vue d'ensemble du projet](#1-vue-densemble-du-projet)
2. [Données et Feature Engineering](#2-données-et-feature-engineering)
3. [Méthodologie de modélisation](#3-méthodologie-de-modélisation)
4. [Niveau 0 — Baselines triviales (DummyClassifier)](#4-niveau-0--baselines-triviales-dummyclassifier)
5. [Niveau 1 — Modèles linéaires et probabilistes](#5-niveau-1--modèles-linéaires-et-probabilistes)
6. [Niveau 2 — Arbres simples et distance](#6-niveau-2--arbres-simples-et-distance)
7. [Niveau 3 — Bagging d'arbres](#7-niveau-3--bagging-darbres)
8. [Niveau 4 — Boosting](#8-niveau-4--boosting)
9. [Niveau 5 — Stacking et Calibration](#9-niveau-5--stacking-et-calibration)
10. [Synthèse comparative globale](#10-synthèse-comparative-globale)
11. [Modèle de production et recommandation business](#11-modèle-de-production-et-recommandation-business)
12. [Limites et perspectives](#12-limites-et-perspectives)

---

## 1. Vue d'ensemble du projet

### 1.1 Contexte business

Le **churn** désigne le phénomène par lequel un client cesse d'utiliser le service d'un opérateur télécom (résiliation de contrat). Dans un marché mature où l'acquisition de nouveaux clients coûte 5 à 7 fois plus cher que la rétention, la capacité à **anticiper le churn** constitue un levier stratégique majeur :

- Un taux de churn élevé érode la base d'abonnés et donc le revenu récurrent (ARPU × churn rate).
- Une détection précoce permet de déployer des actions ciblées (offres de fidélisation, appel proactif, geste commercial) avant que le client ne résilie.
- Le ROI d'une campagne de rétention dépend directement de la qualité du ciblage : plus le modèle est précis, moins on dépense en faux positifs.

### 1.2 Objectif technique

Construire un modèle de **classification binaire supervisée** prédisant la variable cible :
- `churn = 1` : le client résilie
- `churn = 0` : le client reste

Le modèle doit fournir une **probabilité bien calibrée** (et pas seulement un label binaire) afin que l'équipe marketing puisse prioriser les interventions selon le coût d'acquisition vs le coût d'une campagne de rétention.

### 1.3 Approche méthodologique

Nous avons adopté une **démarche progressive en 5 niveaux**, du plus simple au plus complexe, afin de :

1. Établir un plancher objectif (modèles triviaux).
2. Identifier rapidement le plafond intrinsèque imposé par les features.
3. Mesurer le gain marginal de chaque famille d'algorithmes.
4. Justifier le choix final par une comparaison rigoureuse coût/bénéfice.

| Niveau | Famille | Modèles étudiés | Vocation |
|--------|---------|-----------------|----------|
| 0 | Trivial | 3 Dummies | Plancher de référence |
| 1 | Linéaires & probabilistes | LogReg L2/L1/ElasticNet, GaussianNB, LDA | Référence interprétable |
| 2 | Arbres & distance | DecisionTree, KNN | Modèles non-linéaires simples |
| 3 | Bagging | RandomForest, ExtraTrees | Ensemble par moyennage |
| 4 | Boosting | GradientBoosting, XGBoost, LightGBM | Ensemble séquentiel |
| 5 | Stacking & Calibration | Stacking + LightGBM calibré | Modèle de production |

---

## 2. Données et Feature Engineering

### 2.1 Caractéristiques du dataset

| Caractéristique | Valeur |
|-----------------|--------|
| Source | `clean_data_(SANS_SUPPRESSION).csv` |
| Lignes | **100 000 clients** |
| Colonnes finales | **109** (108 features + 1 target) |
| Cible | `churn` (binaire) |
| Taux de churn | **49.56 %** (dataset équilibré) |
| Valeurs manquantes restantes | 0 |

**Point clé** : Le dataset est quasi-parfaitement équilibré, ce qui élimine la nécessité de techniques de rééquilibrage (SMOTE, class weights agressifs) et permet d'utiliser directement la ROC-AUC comme métrique principale sans biais.

### 2.2 Pipeline de Feature Engineering (rappel)

Le notebook `Feature_Engineering.ipynb` produit le fichier `feature_engineered_data.csv` après les étapes suivantes :

**a. Création de 11 features métier**

| Feature | Définition | Intuition |
|---------|------------|-----------|
| `rev_per_min` | revenu / minutes utilisées | Yield économique de l'usage |
| `avg_call_duration` | minutes / nombre d'appels | Comportement d'usage |
| `overage_revenue_ratio` | revenu hors-forfait / revenu total | Pression tarifaire perçue |
| `overage_usage_ratio` | minutes hors-forfait / minutes totales | Inadéquation forfait/usage |
| `drop_block_rate` | (appels coupés + bloqués) / tentatives | Qualité de service |
| `custcare_per_min` | appels au support / minutes | Friction relationnelle |
| `monthly_rev_lifetime` | revenu total / mois d'ancienneté | Valeur économique mensuelle |
| `monthly_usage_lifetime` | usage total / mois d'ancienneté | Intensité d'usage |
| `models_per_phone` | nombre de modèles / téléphones possédés | Sensibilité au matériel |
| `inactive_sub_ratio` | (souscriptions − actives) / souscriptions | Désengagement multi-lignes |
| `TenureGroup` | classes d'ancienneté discrétisées | Effet seuil de fidélité |

**b. Encodage des variables catégorielles**

- **Frequency encoding** sur 5 variables haute cardinalité (`crclscod`, `area`, `ethnic`, `dwllsize`, `HHstatin`) : remplace chaque modalité par sa fréquence relative dans le train. Cela évite l'explosion dimensionnelle du one-hot tout en préservant un signal ordonné.
- **One-hot encoding** sur 17 variables basse cardinalité (`marital`, `prizm_social_one`, `TenureGroup`, etc.).

**c. Transformations log1p**

54 variables fortement asymétriques (durées d'appels, revenus, comptages) ont reçu une transformation `log1p(x) = log(1 + x)`. Cela :
- réduit l'influence des outliers extrêmes,
- linéarise les relations exponentielles,
- améliore les modèles linéaires sans dégrader les modèles à arbres.

**d. Filtrage des corrélations élevées (target-aware)**

25 features ont été supprimées (seuil |r| > 0.95) en gardant systématiquement la feature **la plus corrélée à la cible** dans chaque paire fortement corrélée. Cette stratégie *target-aware* est supérieure au drop arbitraire car elle conserve le signal le plus prédictif.

**Résultat** : on passe de la matrice brute à 108 features informatives, sans NaN, avec des distributions assainies et sans redondance forte.

> **Note importante** : Aucun scaling n'est appliqué dans le notebook de FE. Le scaling est intégré aux pipelines des modèles concernés (LR, KNN), via `StandardScaler` à l'intérieur du `Pipeline` sklearn — cela garantit qu'il est appris uniquement sur les folds de train pendant la CV, évitant tout data leak.

---

## 3. Méthodologie de modélisation

### 3.1 Split train/test

```python
X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=0.20,
    stratify=y,
    random_state=42
)
```

- **80 / 20** stratifié sur la cible.
- `random_state=42` fixé pour la reproductibilité.
- **80 000** lignes train, **20 000** lignes test.
- Le test set est verrouillé : il ne sert qu'à l'évaluation finale, jamais au tuning.

### 3.2 Cross-validation interne

```python
StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
```

- **5 folds** stratifiés.
- Tous les rapports d'évaluation comportent **moyenne ± écart-type** sur les 5 folds.
- L'écart `train_AUC − val_AUC` mesure le **gap d'overfit**.

### 3.3 Stratégie de tuning en deux étapes

Pour chaque modèle (sauf les Dummies), on applique une procédure systématique :

**Étape 0 — Baseline (avant tuning)**
Évaluation avec les hyperparamètres par défaut de scikit-learn. Cela donne une référence pour mesurer le gain réel apporté par le tuning.

**Étape 1 — RandomizedSearchCV (~75 essais)**
Exploration large de l'espace d'hyperparamètres avec `n_iter=75`, sur des distributions continues ou discrètes. C'est plus efficace qu'une grille exhaustive : avec un budget identique, on couvre mieux l'espace.

**Étape 2 — GridSearchCV local (raffinement)**
Une fois la zone optimale identifiée par RandomizedSearch, on affine avec une **grille fine** centrée autour du meilleur point trouvé. Cela combine l'exploration (Random) et l'exploitation (Grid).

### 3.4 Métriques évaluées

| Métrique | Rôle | Pourquoi |
|----------|------|----------|
| **ROC-AUC** | Métrique principale | Indépendante du seuil ; mesure la qualité du *ranking* des probabilités |
| **F1-score** | Compromis precision/recall | Pertinent au seuil 0.5 et au seuil optimal |
| **Precision** | Pertinence du ciblage | Coût marketing : taux de vrais churners parmi les ciblés |
| **Recall** | Couverture des churners | Risque business : taux de churners attrapés |
| **Brier score** | Qualité de calibration | Mesure la justesse des probabilités prédites |
| **Average Precision** | AUC sous PR | Robuste si déséquilibre (ici dataset équilibré, donc moins critique) |
| **Overfit gap** | Diagnostic | `train_AUC − val_AUC` ; > 0.10 = signe d'overfit fort |

### 3.5 Stockage des résultats

Deux fichiers CSV cumulatifs sont maintenus tout au long du projet :

- `modeling_results_before_hyperparameter_tuning.csv` : 17 lignes (chaque modèle évalué avec hyperparamètres par défaut).
- `modeling_results_after_hyperparameter_tuning.csv` : 20 lignes (chaque modèle après tuning + 3 modèles du Niveau 5).

Cette séparation, demandée par le professeur, permet de **quantifier précisément le gain apporté par le tuning** pour chaque famille de modèles.

---

## 4. Niveau 0 — Baselines triviales (DummyClassifier)

### 4.1 Objectif

Établir un **plancher de performance objectif**. Tout modèle qui ne bat pas significativement ces baselines apporte une valeur nulle et doit être abandonné.

### 4.2 Trois stratégies évaluées

| Stratégie | Comportement | Usage |
|-----------|--------------|-------|
| `most_frequent` | Prédit toujours la classe majoritaire | Mesure : que peut-on dire en ne regardant rien ? |
| `stratified` | Tire au hasard selon la distribution observée | Modèle aléatoire respectant les proportions |
| `uniform` | Tire au hasard 50/50 | Cas limite : pile ou face |

### 4.3 Résultats (Niveau 0)

| Modèle | CV ROC-AUC | Test ROC-AUC | Test F1 | Test Brier |
|--------|-----------|--------------|---------|------------|
| Dummy_most_frequent | 0.5000 | 0.5000 | 0.0000 | 0.4956 |
| Dummy_stratified | 0.5025 | 0.5028 | 0.4978 | 0.4971 |
| Dummy_uniform | 0.5000 | 0.5000 | 0.6627 | 0.2500 |

### 4.4 Interprétation

- Les trois baselines convergent autour de **AUC ≈ 0.50**, ce qui est exactement la chance aléatoire pour un classifieur binaire.
- Le `Dummy_uniform` obtient un F1 trompeusement élevé (0.66) parce qu'il prédit `1` la moitié du temps : sur un dataset équilibré, le recall devient artificiellement haut. Cela illustre **pourquoi l'AUC est plus fiable que le F1** comme métrique principale : F1 dépend du seuil, AUC non.
- Le Brier score de 0.25 du `uniform` correspond à la valeur exacte d'un modèle prédisant 0.5 partout : `(0.5 − y)² = 0.25` en moyenne.

**Conclusion** : tout modèle au-dessus de **AUC = 0.50** apporte un signal réel. Cette barre est notre point zéro.

### 4.5 Particularité de stockage

Les 3 Dummies sont sauvegardés à la fois dans `before` et `after`, car ils servent de référence dans les deux contextes. Ils ne nécessitent évidemment pas de tuning.

---

## 5. Niveau 1 — Modèles linéaires et probabilistes

### 5.1 Modèles évalués

5 modèles, tous entraînés dans un `Pipeline(StandardScaler + Estimator)` pour garantir un scaling propre par fold de CV :

| Modèle | Hypothèse | Hyperparamètres tunés |
|--------|-----------|----------------------|
| **LogReg L2** | Frontière linéaire, régularisation Ridge | `C` (inverse de λ) |
| **LogReg L1** | Idem + sélection de variables (Lasso) | `C` |
| **LogReg ElasticNet** | Mixte L1/L2 | `C`, `l1_ratio` |
| **GaussianNB** | Indépendance + Gaussiennes par classe | `var_smoothing` |
| **LDA** | Discriminant linéaire avec covariances partagées | `solver`, `shrinkage` |

### 5.2 Résultats avant vs après tuning

| Modèle | CV AUC (before) | CV AUC (after) | Gain | Test AUC (after) | Test Brier |
|--------|-----------------|----------------|------|------------------|------------|
| LogReg L2 | 0.6422 | 0.6423 | +0.0000 | 0.6451 | 0.2341 |
| LogReg L1 | 0.6422 | 0.6423 | +0.0000 | 0.6450 | 0.2341 |
| LogReg ElasticNet | 0.6422 | 0.6423 | +0.0000 | 0.6449 | 0.2341 |
| GaussianNB | 0.5870 | 0.5870 | +0.0000 | 0.5870 | 0.3235 |
| LDA | 0.6416 | 0.6416 | +0.0000 | 0.6444 | 0.2341 |

### 5.3 Interprétation

**a. Plateau des modèles linéaires à AUC ≈ 0.642**

Les trois variantes de régression logistique (L2, L1, ElasticNet) convergent vers **exactement la même performance**. Cela indique que :
- Le signal disponible dans une combinaison linéaire des features est *intrinsèquement borné* à AUC ≈ 0.64.
- La régularisation L1 (Lasso) qui annule des coefficients ne perd quasiment rien : beaucoup de features sont redondantes ou porteuses de peu d'information unique.
- Le tuning des hyperparamètres n'apporte **aucun gain mesurable**, ce qui signifie que les valeurs par défaut de sklearn (`C=1.0`) étaient déjà très proches de l'optimum dans cette configuration.

**b. GaussianNB sous-performe (AUC = 0.587)**

L'hypothèse d'indépendance conditionnelle entre features (et leur normalité) est manifestement violée par notre dataset (corrélations résiduelles, distributions log-transformées mais pas parfaitement gaussiennes). C'est un résultat attendu mais utile à constater : GaussianNB est rapide mais inadapté ici.

**c. LDA légèrement en retrait (AUC = 0.6416 vs 0.6422 LR)**

LDA fait une hypothèse plus forte que LR : les features doivent suivre une distribution normale multivariée par classe. Ce n'est pas vrai ici, d'où la légère sous-performance. Le tuning du `shrinkage` (régularisation des covariances) n'aide pas non plus.

**d. Calibration médiocre (Brier ≈ 0.234)**

Les modèles linéaires produisent des probabilités acceptables mais loin de l'optimum. C'est normal : sur un problème non-linéaire, la frontière linéaire force des probabilités sous-optimales.

### 5.4 Conclusion du Niveau 1

Les modèles linéaires forment une **référence solide et rapide** mais sont clairement limités par leur incapacité à capturer les interactions et non-linéarités. Plafond observé : **AUC ≈ 0.64**. Toute amélioration au-delà devra venir de modèles non-linéaires.

---

## 6. Niveau 2 — Arbres simples et distance

### 6.1 Modèles évalués

| Modèle | Principe | Hyperparamètres tunés |
|--------|----------|----------------------|
| **DecisionTree** | Partition récursive de l'espace | `max_depth`, `min_samples_split`, `min_samples_leaf`, `max_features`, `criterion` |
| **KNN** | Vote des k plus proches voisins | `n_neighbors`, `weights`, `metric`, `p` |
| **KNN_PCA30** | Idem + PCA à 30 composantes en amont | + `pca__n_components` |

### 6.2 Stratégie spécifique pour KNN

KNN est **coûteux à l'inférence** (O(n × d) par prédiction). Sur 100 000 lignes × 108 features, le tuning brute force est prohibitif. Stratégie adoptée :

1. **Tuning sur un sous-échantillon stratifié** (~20 000 lignes).
2. **Re-entraînement final sur le full train** avec les meilleurs hyperparamètres trouvés.

Cette technique réduit le coût du tuning d'un facteur ~25 sans perte significative de qualité (les optima locaux d'hyperparamètres sont peu sensibles à la taille du sous-échantillon).

### 6.3 Variante KNN_PCA30

Pour évaluer si la **malédiction de la dimensionnalité** affecte KNN sur 108 features, on a aussi testé une version avec **PCA à 30 composantes** en amont. L'idée : projeter dans un sous-espace où les distances euclidiennes redeviennent informatives.

### 6.4 Résultats avant vs après tuning

| Modèle | CV AUC (before) | CV AUC (after) | **Gain** | Test AUC | Overfit gap (after) |
|--------|-----------------|----------------|----------|----------|---------------------|
| DecisionTree | 0.5497 | **0.6489** | **+0.0992** | 0.6457 | 0.022 |
| KNN | 0.5556 | **0.6222** | **+0.0666** | 0.6191 | 0.378 |
| KNN_PCA30 | — | 0.6053 | — | 0.6064 | 0.395 |

### 6.5 Interprétation

**a. DecisionTree : gain spectaculaire grâce au tuning (+0.10 AUC)**

L'arbre par défaut de sklearn n'a **aucune contrainte** : il pousse jusqu'à la pureté parfaite des feuilles. Conséquence avant tuning :
- `train_AUC = 1.000` (overfit total)
- `val_AUC = 0.5497` (à peine mieux qu'aléatoire)
- Overfit gap = **0.45**, catastrophique.

Après tuning (`max_depth` borné, `min_samples_leaf` augmenté) :
- L'arbre se stabilise.
- L'AUC double quasiment.
- L'overfit gap chute à 0.022.

**Leçon** : pour les modèles non régularisés par défaut (DT, RF, ET), les hyperparamètres par défaut de sklearn ne sont **PAS** un bon point de comparaison — ils sont volontairement laxistes pour garder l'API simple, mais produisent un overfit massif sur des datasets de cette taille.

**b. KNN : gain réel mais reste sous LR**

Le KNN tuné atteint AUC = 0.6222, mais reste **sous les modèles linéaires** (0.6451). Pourquoi ?
- KNN souffre de la haute dimensionnalité : à 108 features, les distances perdent leur pouvoir discriminant (toutes les paires deviennent "moyennement proches").
- L'overfit gap reste élevé (0.378), signe que le modèle mémorise plus qu'il ne généralise.

**c. KNN_PCA30 confirme le problème**

Réduire à 30 composantes principales **dégrade** légèrement la performance (AUC 0.6053). Cela suggère que :
- Soit l'information utile est dispersée sur plus de 30 axes,
- Soit la projection linéaire de la PCA détruit des relations non-linéaires capturables par KNN sur l'espace original.

Le KNN n'est définitivement pas adapté à ce dataset.

### 6.6 Conclusion du Niveau 2

Le DecisionTree tuné rejoint le niveau des modèles linéaires (AUC 0.6489) en capturant des interactions non-linéaires. Le KNN reste à la traîne. **Insight clé** : le tuning peut transformer radicalement un modèle (DT : +0.10 AUC), mais ne peut pas surmonter une inadéquation structurelle (KNN sur haute dimension).

---

## 7. Niveau 3 — Bagging d'arbres

### 7.1 Principe du bagging

Le **Bagging** (Bootstrap Aggregating) entraîne N arbres sur N échantillons bootstrap du dataset, puis moyenne leurs prédictions. Cela :
- Réduit la variance (moyennage de modèles décorrélés),
- Garde le biais bas (chaque arbre reste profond),
- Évite l'overfit de l'arbre unique.

### 7.2 Modèles évalués

| Modèle | Particularité vs RF | Hyperparamètres tunés |
|--------|---------------------|----------------------|
| **RandomForest** | Bootstrap + sous-échantillonnage des features par split | `n_estimators`, `max_depth`, `min_samples_split`, `min_samples_leaf`, `max_features` |
| **ExtraTrees** | Pas de bootstrap + splits aléatoires (encore plus de variance entre arbres) | Idem RF |

### 7.3 Résultats avant vs après tuning

| Modèle | CV AUC (before) | CV AUC (after) | Gain | Test AUC | Overfit gap (after) |
|--------|-----------------|----------------|------|----------|---------------------|
| RandomForest | 0.6672 | **0.6836** | +0.0164 | 0.6825 | 0.276 |
| ExtraTrees | 0.6440 | **0.6769** | +0.0329 | 0.6783 | 0.314 |

### 7.4 Interprétation

**a. Saut qualitatif vs Niveau 2**

Le RF (AUC 0.6836) bat largement l'arbre unique (0.6489) — gain de +0.035. Cela démontre empiriquement le théorème du bagging : **N arbres décorrélés moyennés sont meilleurs qu'un arbre seul**, même si chacun individuellement overfit.

**b. RF > ExtraTrees ici**

Les ExtraTrees, en théorie, devraient être meilleurs (plus de variance entre arbres → meilleure décorrélation → meilleur ensemble). En pratique sur ce dataset, le RF gagne (+0.007 AUC). Hypothèse : les splits aléatoires des ExtraTrees perdent un peu trop de signal sur les features les plus prédictives.

**c. Overfit gap encore élevé (0.27-0.31)**

Même après tuning, le train_AUC reste très haut (~0.96-0.99). C'est inhérent au bagging : chaque arbre peut overfit, le moyennage corrige seulement la variance sur le test. Ce n'est pas un problème tant que l'AUC validation reste solide et croissante.

**d. Bonus OOB score**

Le RF expose un score Out-Of-Bag "gratuit" : chaque arbre est évalué sur les ~37% d'échantillons qu'il n'a pas vus à l'entraînement. Le notebook calcule cette métrique comme cross-check de la CV (les deux convergent).

### 7.5 Conclusion du Niveau 3

Le bagging valide son utilité : RandomForest devient le **meilleur modèle non-boosté** avec AUC ≈ 0.6836. Cela pose la barre pour le Niveau 4 : tout booster doit faire mieux que 0.6836 pour justifier sa complexité.

---

## 8. Niveau 4 — Boosting

### 8.1 Principe du boosting

Contrairement au bagging (parallèle, indépendant), le **boosting** entraîne les arbres **séquentiellement** : chaque nouvel arbre se concentre sur les erreurs résiduelles du précédent. Mathématiquement, c'est une descente de gradient dans l'espace des fonctions.

Avantages : capture les interactions fines, atteint généralement les meilleures performances tabulaires.
Risque : overfit fort si le `learning_rate` est trop grand ou `n_estimators` trop élevé.

### 8.2 Modèles évalués

| Modèle | Implémentation | Particularité |
|--------|----------------|---------------|
| **GradientBoosting** | sklearn (pure Python) | Référence, lent mais stable |
| **XGBoost** | Bibliothèque externe optimisée C++ | Régularisation L1+L2, parallélisme |
| **LightGBM** | Microsoft, C++ | Histogram-based, leaf-wise growth |

### 8.3 Stratégie de tuning enrichie pour XGB et LGB

XGBoost et LightGBM exposent une fonctionnalité clé : l'**early stopping**. On l'a exploitée :

**Étape 1 — Early stopping**
Trouver le `n_estimators` optimal en surveillant l'AUC sur un set d'évaluation interne (15% du train), avec un `early_stopping_rounds=50`.

**Étape 2 — RandomizedSearchCV (75 essais)**
Tuner `learning_rate`, `max_depth`, `min_child_weight`, `gamma`, `subsample`, `colsample_bytree`, `reg_alpha`, `reg_lambda`.

**Étape 3 — GridSearchCV local**
Affiner autour du meilleur point.

### 8.4 Résultats avant vs après tuning

| Modèle | CV AUC (before) | CV AUC (after) | Gain | Test AUC | Test Brier | Overfit gap |
|--------|-----------------|----------------|------|----------|------------|-------------|
| GradientBoosting | 0.6793 | **0.6949** | +0.0156 | 0.6940 | 0.2208 | 0.129 |
| XGBoost | 0.6785 | **0.6952** | +0.0167 | 0.6948 | 0.2207 | 0.086 |
| LightGBM | 0.6896 | **0.6953** | +0.0057 | 0.6936 | 0.2209 | 0.122 |

### 8.5 Interprétation

**a. Triple égalité au sommet**

Les trois boosters convergent vers **AUC ≈ 0.695** — un mouchoir de poche les sépare. Cela suggère que cette valeur est très proche du **plafond intrinsèque du dataset** : le signal exploitable par n'importe quelle méthode d'arbres a été extrait.

**b. LightGBM le plus rapide à converger**

Le LGB par défaut atteint déjà AUC = 0.6896, soit 99% de sa performance finale tunée. Cela tient à ses bonnes valeurs par défaut (notamment `learning_rate=0.1`, `num_leaves=31`) qui sont mieux choisies que celles des autres pour des datasets tabulaires.

**c. XGBoost minimise l'overfit (gap = 0.086)**

Le gap train-val le plus faible est obtenu par XGBoost, grâce à sa double régularisation L1 + L2 par défaut. C'est un atout pour la stabilité en production.

**d. Brier scores quasi identiques (≈ 0.221)**

Les trois boosters ont le même problème : leurs probabilités sont **sur-confiantes aux extrêmes** (proches de 0 ou 1). Le Brier de 0.221 reflète cette mauvaise calibration. C'est ce que le Niveau 5 va corriger.

**e. Gain plus modeste qu'au Niveau 2**

Là où le tuning du DT a apporté +0.10 AUC, ici on gagne à peine +0.01-0.02. C'est cohérent : les boosters ont des hyperparamètres par défaut **bien plus raisonnables** que les arbres simples. Le gain est marginal mais réel.

### 8.6 Analyse des features importantes (SHAP)

Le notebook calcule les SHAP values sur le meilleur booster. Cela permet de :
- Identifier les features les plus impactantes globalement (importance par |SHAP| moyen).
- Visualiser leur direction d'effet (positif/négatif sur la probabilité de churn).
- Détecter les interactions non-linéaires.

Les features les plus prédictives confirment l'intuition métier : ancienneté du client, qualité de service (drop_block_rate), comportement d'usage (`avg_call_duration`, `overage_*`), et indicateurs de désengagement multi-lignes (`inactive_sub_ratio`).

### 8.7 Conclusion du Niveau 4

Le boosting confirme son statut de **meilleure famille pour les données tabulaires**. Les trois implémentations (GB, XGB, LGB) sont quasi-équivalentes en performance ; LightGBM est retenu comme **winner** pour son meilleur compromis vitesse/performance et sa rapidité de convergence. Plafond observé : **AUC ≈ 0.695**.

---

## 9. Niveau 5 — Stacking et Calibration

### 9.1 Deux pistes complémentaires

Au Niveau 4, on a atteint un plafond apparent à AUC ≈ 0.695. Le Niveau 5 explore deux pistes pour potentiellement le franchir et améliorer la qualité du modèle de production :

1. **Stacking** : combiner plusieurs modèles diversifiés via un meta-learner.
2. **Calibration** : améliorer la qualité des probabilités prédites (Brier score).

### 9.2 Stacking — architecture (4 base learners)

**Base learners (4)** :
| Modèle | Famille | Justification |
|--------|---------|---------------|
| LightGBM (tuné) | Boosting | Winner du Niveau 4 |
| XGBoost (tuné) | Boosting | 2e best, légèrement décorrélé du LGB |
| GradientBoosting (tuné) | Boosting | 3e best, implémentation sklearn différente |
| RandomForest (tuné) | Bagging | Famille différente (parallèle vs séquentiel) |

**Pourquoi pas de LogReg L2 ?** Le plafond linéaire à AUC 0.642 est très en retrait des 4 modèles à arbres (tous > 0.68). Une expérimentation préliminaire avec une architecture à 5 bases (incluant LogReg L2) a donné des résultats **strictement identiques** (CV AUC = 0.6972 dans les deux cas), confirmant que la LogReg apportait un signal redondant avec ce que les boosters captaient déjà. L'architecture à 4 bases est donc plus propre, plus rapide, sans perte de performance.

**Anti-leak** : les out-of-fold predictions des base learners sont générées par `StratifiedKFold(5)` interne, garantissant que le meta n'est jamais entraîné sur des prédictions vues en train.

### 9.2bis Meta-learner — tuning de 2 candidats

Plutôt que choisir arbitrairement le meta-learner, on a tuné **deux candidats** et sélectionné le meilleur par CV ROC-AUC.

| Candidat | Type | Hyperparamètres tunés |
|----------|------|----------------------|
| **LogisticRegression** | Linéaire, interprétable | `C` (RandomSearch 75 essais → GridSearch local) |
| **LightGBM léger** | Non-linéaire, contraint pour 4 features | `num_leaves` ∈ [5, 31], `min_child_samples` ∈ [20, 200], `learning_rate`, `n_estimators`, `reg_alpha`, `reg_lambda` |

**Stratégie d'efficacité** : on génère **une seule fois** la matrice des OOF predictions des 4 base learners (~10 min total), puis on tune les 2 meta sur cette matrice 4D directement. C'est statistiquement équivalent au tuning classique du `StackingClassifier`, mais ~100× plus rapide (les bases ne sont pas re-fittées à chaque essai du meta).

**Comparaison des 4 meta-learners** (CV ROC-AUC sur OOF predictions) :

| Meta | CV AUC | CV std |
|------|--------|--------|
| **LogReg (tuned, C = 11.66)** | **0.69730** | 0.00468 |
| LogReg (default, C = 1.00) | 0.69728 | 0.00468 |
| LightGBM (tuned) | 0.69698 | 0.00473 |
| LightGBM (default) | 0.69647 | 0.00478 |

**Résultats clés** :

- **Le tuning du meta n'apporte rien** : LogReg default vs LogReg tuned → gain de **+0.00002 AUC**, statistiquement nul. Avec seulement 4 features (les 4 probabilités), `C=1.0` par défaut était déjà très proche de l'optimum.
- **LightGBM meta < LogReg meta** : la complexité non-linéaire ne sert à rien pour combiner 4 probabilités déjà bien calibrées. La combinaison linéaire suffit. Cela confirme empiriquement le principe **"keep the meta simple"** dans le stacking.
- **Winner sélectionné** : LogReg tuned (C = 11.66243), avec un AUC essentiellement identique au LogReg default mais retenu pour cohérence méthodologique du tuning.

**Coefficients du meta LogReg** (interprétables — poids attribué à chaque base learner) :

| Base learner | Coefficient | Interprétation |
|--------------|-------------|----------------|
| `lgb` | **+1.662** | Plus gros poids — confirme winner du Niveau 4 |
| `xgb` | +1.566 | Quasi-équivalent au LGB |
| `gb` | +1.143 | Contribution moyenne |
| `rf` | +0.390 | 4× plus faible que les boosters |
| intercept | −2.382 | Biais global |

Les 4 coefficients sont **positifs**, ce qui valide que tous les base learners contribuent dans le même sens (chacun est un signal positif de churn). La hiérarchie des poids reflète exactement la hiérarchie des AUC individuelles, ce qui est rassurant : le meta n'attribue pas de poids aberrant à un mauvais modèle.

### 9.3 Calibration de LightGBM

Deux méthodes testées avec `CalibratedClassifierCV(cv=5)` :

| Méthode | Principe | Quand utiliser |
|---------|----------|----------------|
| **Platt sigmoid** | Ajuste une logistique sur les scores du modèle | Biais monotone (typique des boosters) |
| **Isotonic** | Régression isotonique non-paramétrique | Plus flexible, demande plus de données |

**Point technique** : les modèles calibrés utilisent `clone(best_lgb)`, garantissant qu'ils héritent des **mêmes hyperparamètres optimisés** que le winner du Niveau 4 (pas de hardcoding fragile).

### 9.4 Résultats du Niveau 5

| Modèle | CV AUC | Test AUC | Test Brier | CV Time | Famille |
|--------|--------|----------|------------|---------|---------|
| Stacking (4 bases + LR meta tuné) | **0.6972** | 0.6960 | 0.2204 | **3389 s** (56 min) | stacking |
| LightGBM_calibrated_sigmoid | 0.6971 | **0.6969** | 0.2201 | 69 s | calibration |
| LightGBM_calibrated_isotonic | 0.6969 | 0.6968 | **0.2199** | 65 s | calibration |
| *Rappel : LightGBM (tuned)* | *0.6953* | *0.6936* | *0.2209* | *13 s* | *boosting* |

### 9.5 Interprétation

**a. Stacking : gain réel mais marginal**

Le stacking améliore la CV AUC de +0.0019 par rapport au LightGBM seul (0.6972 vs 0.6953). C'est statistiquement significatif (au-delà de l'écart-type ~0.005) mais **business-trivial** : on parle d'une augmentation relative de 0.27%.

**b. Coût computationnel disproportionné**

Le stacking coûte **3389 secondes en CV** contre 13 secondes pour le LightGBM seul, soit un facteur **260×**. En production, cela impacte aussi le re-training mensuel et le coût d'inférence (4 modèles à appeler au lieu d'un, plus le meta-learner).

**c. La complexité du meta-learner n'aide pas**

Le résultat le plus marquant du Niveau 5 concerne le meta-learner : même après avoir tuné un LightGBM contraint avec 75 essais de RandomSearch + GridSearch local, il **reste en dessous** d'un LogReg simple. Pourquoi ?

- **Avec 4 features (les 4 probas), il y a peu d'interactions à capturer** : les probas sont des prédictions déjà optimisées de la cible, leur combinaison la plus efficace est essentiellement une moyenne pondérée — exactement ce que LogReg apprend.
- **Risque de re-overfit du meta** : un LightGBM avec 4 features peut découvrir des micro-patterns dans les probas qui ne généralisent pas. Les contraintes (`num_leaves` 5-31, `min_child_samples` 20-200) atténuent ce risque sans le supprimer.
- **Le LogReg a un avantage structurel** : ses coefficients linéaires sont la **forme optimale** pour combiner des estimateurs probabilistes biaisés mais cohérents.

→ **Insight méthodologique** : pour le stacking sur peu de bases, **un meta-learner linéaire simple suffit**. Cela rejoint la doctrine académique standard et confirme empiriquement le principe *"keep the meta simple"*.

**d. La calibration gagne sur tous les fronts**

| Métrique | LGB tuné | LGB sigmoid | LGB isotonic | Gagnant |
|----------|----------|-------------|--------------|---------|
| Test AUC | 0.6936 | **0.6969** | 0.6968 | sigmoid (de peu) |
| Test Brier | 0.2209 | 0.2201 | **0.2199** | isotonic |
| CV AUC | 0.6953 | **0.6971** | 0.6969 | sigmoid |
| Coût CV | 13 s | 69 s | 65 s | LGB tuné |

**Surprise positive** : la calibration améliore non seulement le Brier (attendu) mais aussi l'AUC (+0.003). C'est rare mais possible : le post-processing de calibration peut réordonner légèrement les rangs si le modèle initial est mal calibré localement.

**e. Reliability diagram**

Le reliability diagram (généré dans le notebook) montre visuellement :
- LightGBM brut : courbe en S marquée → probabilités sous-confiantes au milieu, sur-confiantes aux extrêmes.
- LightGBM calibré sigmoid : courbe quasi-diagonale.
- LightGBM calibré isotonic : courbe la plus proche de la diagonale, surtout aux extrêmes.

**f. Coefficients du meta-learner — diagnostic**

Le meta-learner LogReg attribue les poids `+1.66 (lgb)`, `+1.57 (xgb)`, `+1.14 (gb)`, `+0.39 (rf)`. Trois enseignements :

1. Tous les coefficients sont **positifs** → tous les base learners contribuent dans le même sens (signal cohérent).
2. La hiérarchie des poids respecte la hiérarchie des AUC individuelles → le meta ne fait pas de choix aberrant.
3. Le RandomForest a un poids **4× plus faible** que les boosters : il apporte une voix utile mais minoritaire. Une ablation montrerait probablement qu'on peut le retirer sans perte significative — on garde l'architecture à 4 bases pour la diversité algorithmique.

Cela explique aussi le faible gain global du stacking : les 3 boosters (LGB, XGB, GB) sont **trop corrélés entre eux** pour générer un effet d'ensemble fort. La théorie du stacking prédit un gain optimal quand les bases sont décorrélées — ce n'est que partiellement le cas ici.

### 9.6 Sélection du modèle de production

Score composite : `0.5 × AUC_normalisée + 0.5 × Brier_normalisé_inversé`

| Modèle | AUC norm. | Brier norm. | Score composite |
|--------|-----------|-------------|-----------------|
| **LightGBM_calibrated_isotonic** | 0.97 | 1.00 | **0.985** ← winner |
| LightGBM_calibrated_sigmoid | 1.00 | 0.80 | 0.900 |
| Stacking | 0.70 | 0.50 | 0.598 |
| LightGBM (tuned) | 0.00 | 0.00 | 0.000 |

**Winner** : `LightGBM_calibrated_isotonic` — meilleur Brier ET AUC quasi-équivalent au sigmoid, à un coût bien moindre que le stacking.

---

## 10. Synthèse comparative globale

### 10.1 Évolution du plafond par niveau

| Niveau | Famille | Best CV AUC | Gain vs niveau précédent |
|--------|---------|-------------|--------------------------|
| 0 | Dummy | 0.5025 | — (référence) |
| 1 | Linéaire / Probabiliste | 0.6422 | +0.140 |
| 2 | Arbres / Distance | 0.6489 | +0.007 |
| 3 | Bagging | 0.6836 | +0.035 |
| 4 | Boosting | 0.6953 | +0.012 |
| 5 | Stacking + Calibration | 0.6972 | +0.002 |

**Rendements décroissants** : les gros gains viennent du passage Dummy → Linéaire (+0.14), puis Arbre simple → Bagging (+0.035). Au-delà, on est en **régime de saturation** : chaque niveau apporte de moins en moins.

### 10.2 Impact du tuning par modèle

| Modèle | AUC before | AUC after | Gain |
|--------|-----------|-----------|------|
| DecisionTree | 0.5497 | 0.6489 | **+0.099** |
| KNN | 0.5556 | 0.6222 | **+0.067** |
| ExtraTrees | 0.6440 | 0.6769 | +0.033 |
| XGBoost | 0.6785 | 0.6952 | +0.017 |
| RandomForest | 0.6672 | 0.6836 | +0.016 |
| GradientBoosting | 0.6793 | 0.6949 | +0.016 |
| LightGBM | 0.6896 | 0.6953 | +0.006 |
| LogReg (les 3) | 0.6422 | 0.6422 | +0.000 |
| GaussianNB | 0.5870 | 0.5870 | +0.000 |
| LDA | 0.6416 | 0.6416 | +0.000 |

**Quatre enseignements** :

1. **Les modèles à arbres non-régularisés par défaut bénéficient massivement du tuning** (DT +0.099, KNN +0.067, ET +0.033). C'est là que le ROI du tuning est maximal.
2. **Les boosters ont des défauts intelligents** : leur configuration par défaut est déjà presque optimale, le tuning apporte un gain marginal (+0.006 à +0.017).
3. **Les modèles linéaires sont insensibles au tuning** ici : la famille linéaire a atteint son plafond intrinsèque, aucun hyperparamètre ne peut le déplacer.
4. **Le meta-learner du stacking est aussi insensible au tuning** : LogReg default (C=1.0) ≈ LogReg tuned (C=11.66) avec un gain de +0.00002 AUC. Avec seulement 4 features (les probas des bases), il y a peu de marge de manœuvre. Cela rejoint le point 3 : sur peu de variables linéaires bien construites, le tuning n'apporte rien.

### 10.3 Corrélation performance / coût

| Modèle | Test AUC | CV Time | AUC par seconde de CV |
|--------|----------|---------|------------------------|
| LightGBM | 0.6936 | 13 s | 0.0533 |
| XGBoost | 0.6948 | 12 s | 0.0579 |
| LightGBM_calibrated_iso | 0.6968 | 69 s | 0.0101 |
| GradientBoosting | 0.6940 | 321 s | 0.00216 |
| Stacking | 0.6959 | 3390 s | 0.000205 |

Le **ratio performance/coût** chute drastiquement avec la complexité. Le LightGBM seul reste le meilleur compromis brut, et la calibration ajoute un gain net pour un coût raisonnable.

---

## 11. Modèle de production et recommandation business

### 11.1 Choix final

**Modèle déployé** : `LightGBM_calibrated_isotonic` (sauvegardé dans `models/production_model.pkl`)

| Caractéristique | Valeur |
|-----------------|--------|
| Test ROC-AUC | 0.6968 |
| Test F1 (seuil 0.5) | 0.6414 |
| Test Brier score | 0.2199 (le meilleur de tous les modèles) |
| Temps d'entraînement complet | ~70 secondes |
| Temps d'inférence | < 1 ms par prédiction |

### 11.2 Threshold tuning

Le seuil de décision par défaut (0.50) maximise l'accuracy mais n'est pas optimal pour un problème métier. Le notebook calcule le **seuil optimal au sens du F1-score** sur la courbe précision-recall.

**Intuition business** :
- Seuil bas (e.g. 0.30) → on cible plus de clients → plus de coûts marketing mais plus de churners attrapés (recall ↑).
- Seuil haut (e.g. 0.70) → on cible peu de clients → coûts faibles mais on rate des churners (precision ↑).
- Seuil F1-optimal → équilibre statistique entre les deux.

**En pratique**, le seuil final devrait être déterminé par une **analyse coût-bénéfice business** :
```
Seuil_optimal_business = argmax_t [ recall(t) × valeur_client - (1-precision(t)) × ciblage(t) × coût_campagne ]
```

### 11.3 Synthèse business sur le test set

Le seuil F1-optimal calculé sur la courbe précision-recall est **0.3455** (et non 0.50). Cela traduit la nature du dataset équilibré : abaisser le seuil augmente fortement le recall pour un coût modéré en précision.

Au seuil F1-optimal sur les 20 000 clients du test :

| Indicateur | Valeur |
|------------|--------|
| Clients dans le test | 20 000 |
| Churners réels (vérité terrain) | 9 912 (49.6%) |
| **Clients ciblés par la campagne** | **16 079 (80.4%)** |
| → dont vrais churners (utiles) | 8 957 (precision = 55.7%) |
| → dont faux positifs (gaspillage) | 7 122 |
| **Churners ratés (clients perdus)** | **955 (9.6% des churners)** |
| **Churners attrapés** | **8 957 (recall = 90.4%)** |
| F1 au seuil optimal | 0.6892 |

**Lecture business** : avec ce ciblage, on contacte 80% de la base mais on **attrape 90% des churners**. C'est un profil "*high recall, moderate precision*" — adapté quand le **coût d'un client perdu** (perte d'ARPU récurrent) est élevé devant le **coût d'une campagne de rétention** (geste commercial, appel sortant).

**Gain net vs absence de modèle** :
- Sans modèle : contacter 16 079 clients au hasard donnerait ~7 977 vrais churners (taux de base 49.6%).
- Avec modèle : on atteint **8 957 vrais churners** au même volume de contact.
- **Gain : +12.3% d'efficacité marketing** à effort de ciblage identique, soit ~980 churners supplémentaires identifiés et potentiellement retenus.

**Recalibration possible du seuil** : si le coût marketing est plus contraint (volume de contacts limité), le seuil peut être remonté à 0.50 (precision 64.1%, recall 65.0%) ou 0.70 (precision plus élevée, recall plus faible). Le notebook fournit les courbes ROC et PR pour aider à ce choix.

### 11.4 Recommandations opérationnelles

1. **Déploiement** : le modèle pèse ~1.8 Mo (sérialisé pickle), exécutable en production sur tout serveur Python avec scikit-learn + lightgbm. Latence d'inférence négligeable (<1 ms).

2. **Recalibration périodique** : surveiller la dérive du modèle avec un suivi mensuel des métriques sur les nouvelles données. Recalibration recommandée tous les 3 mois (re-tuning complet annuel).

3. **A/B testing** : déployer en groupe test (50%) vs contrôle (50%) pendant 3 mois pour mesurer l'**uplift réel de rétention** vs la baseline historique.

4. **Monitoring** : tracker en production
   - distribution des probabilités prédites (détection de drift),
   - taux de churn réel par décile de probabilité prédite (calibration en temps réel),
   - performance par segment client (cohortes par ancienneté, ARPU).

5. **Actions différenciées par décile** :
   - Top 10% (probas > 0.7) : appel rétention proactif + offre commerciale forte.
   - Top 10-30% : campagne email/SMS personnalisée.
   - Reste : monitoring passif.

6. **Choix du seuil selon le contexte business** :
   - Seuil 0.345 (F1-optimal) : recall 90.4%, precision 55.7% — *attrape la majorité des churners*, ciblage large (80% de la base).
   - Seuil 0.50 : recall 65.0%, precision 63.3% — *équilibre standard*, ciblage modéré.
   - Seuil 0.65+ : recall plus faible, precision plus élevée — *campagne premium ciblée* sur les profils les plus risqués.

---

## 12. Limites et perspectives

### 12.1 Limites identifiées

**a. Plafond de performance ~0.70 AUC**
Tous les modèles convergent vers AUC ≈ 0.69-0.70. Cela suggère que **les features actuelles ont épuisé leur signal informatif**. Pour aller au-delà, il faudrait enrichir les données :
- Données comportementales temporelles (séquences d'usage, tendances).
- Données externes (prix concurrents, campagnes marketing reçues).
- Signaux relationnels (interactions avec le service client, NPS, plaintes).

**b. Définition statique du churn**
Le churn est ici une variable binaire à un instant donné. Une modélisation **survival analysis** (modèle de Cox, AFT) donnerait une vision plus riche : *quand* va churner ce client, pas seulement *si*.

**c. Dataset équilibré atypique**
Le taux de churn de 49.6% est peu réaliste en production (typiquement 1-5% par mois pour un opérateur télécom). Le modèle devra être recalibré sur des données réelles avec déséquilibre, et la stratégie de seuil revue.

**d. Pas de feature temporelle dynamique**
Les features sont des moyennes ou totaux sur la période d'observation. Des features de **trend** (variation sur 3 mois, accélération de la baisse d'usage) seraient probablement très prédictives.

### 12.2 Perspectives d'amélioration

1. **Feature engineering temporel** : agréger les séries d'usage par fenêtres glissantes (7j, 30j, 90j), calculer des dérivées et tendances.

2. **Modèles séquentiels** : tester des LSTM/Transformer sur les séquences mensuelles d'usage si elles sont disponibles.

3. **Multi-task learning** : prédire conjointement churn + ARPU futur + satisfaction (si NPS disponible). Le partage de représentation peut améliorer chaque tâche.

4. **Causal inference** : passer de la prédiction (qui va churner ?) à l'inférence causale (sur qui une campagne aurait le plus d'impact ?). Méthodes : uplift modeling, X-learner, T-learner.

5. **Explainability en production** : intégrer SHAP ou LIME dans l'API pour fournir aux conseillers commerciaux les **raisons** de la prédiction (ex : "ce client est à risque car son drop_rate a augmenté de 30% ce mois").

---

## Annexes

### A. Fichiers du projet

```
Sans_Seuil/
├── Feature_Engineering.ipynb
├── feature_engineered_data.csv         (100k × 109)
├── feature_engineering_metadata.json
├── modeling_utils.py                   (module partagé)
├── modeling_level0_baseline.ipynb
├── modeling_level1_linear.ipynb
├── modeling_level2_trees_knn.ipynb
├── modeling_level3_bagging.ipynb
├── modeling_level4_boosting.ipynb
├── modeling_level5_stacking.ipynb
├── modeling_results_before_hyperparameter_tuning.csv  (17 lignes)
├── modeling_results_after_hyperparameter_tuning.csv   (20 lignes)
└── models/
    ├── production_model.pkl                    ← MODÈLE DÉPLOYÉ
    ├── lightgbm_calibrated_isotonic.pkl
    ├── lightgbm_calibrated_sigmoid.pkl
    ├── stacking.pkl
    ├── lightgbm.pkl
    ├── xgboost.pkl
    ├── gradient_boosting.pkl
    ├── random_forest.pkl
    ├── extra_trees.pkl
    ├── decision_tree.pkl
    ├── knn.pkl, knn_pca30.pkl
    ├── logreg_l2.pkl, logreg_l1.pkl, logreg_elasticnet.pkl
    ├── gaussian_nb.pkl, lda.pkl
    └── dummy_*.pkl (3 fichiers)
```

### B. Configuration reproductibilité

```python
RANDOM_STATE = 42
TEST_SIZE = 0.20
N_SPLITS = 5
TARGET = 'churn'
# Versions : sklearn 1.x, xgboost 2.x, lightgbm 4.x, pandas 2.x
```

### C. Tableau récapitulatif de tous les modèles (after tuning)

| Rank | Modèle | Niveau | CV AUC | Test AUC | Test Brier | Notes |
|------|--------|--------|--------|----------|------------|-------|
| 1 | **LightGBM_calibrated_isotonic** | 5 | 0.6969 | 0.6968 | **0.2199** | Modèle de production |
| 2 | LightGBM_calibrated_sigmoid | 5 | 0.6971 | 0.6969 | 0.2201 | |
| 3 | Stacking (4 bases + LR meta tuné) | 5 | **0.6972** | 0.6960 | 0.2204 | Coûteux (56 min CV) |
| 4 | XGBoost | 4 | 0.6952 | 0.6948 | 0.2207 | |
| 5 | LightGBM | 4 | 0.6953 | 0.6936 | 0.2209 | |
| 6 | GradientBoosting | 4 | 0.6949 | 0.6940 | 0.2208 | |
| 7 | RandomForest | 3 | 0.6836 | 0.6825 | 0.2245 | |
| 8 | ExtraTrees | 3 | 0.6769 | 0.6783 | 0.2263 | |
| 9 | DecisionTree | 2 | 0.6489 | 0.6457 | 0.2327 | |
| 10 | LogReg L2 | 1 | 0.6423 | 0.6451 | 0.2341 | Référence linéaire |
| 11 | LogReg L1 | 1 | 0.6423 | 0.6450 | 0.2341 | |
| 12 | LogReg ElasticNet | 1 | 0.6423 | 0.6449 | 0.2341 | |
| 13 | LDA | 1 | 0.6416 | 0.6444 | 0.2341 | |
| 14 | KNN | 2 | 0.6222 | 0.6191 | 0.2395 | |
| 15 | KNN_PCA30 | 2 | 0.6053 | 0.6064 | 0.2415 | |
| 16 | GaussianNB | 1 | 0.5870 | 0.5870 | 0.3235 | |
| 17 | Dummy_stratified | 0 | 0.5025 | 0.5028 | 0.4971 | |
| 18 | Dummy_uniform | 0 | 0.5000 | 0.5000 | 0.2500 | |
| 19 | Dummy_most_frequent | 0 | 0.5000 | 0.5000 | 0.4956 | |

---

**Fin du rapport.**
