# 📋 Rapport détaillé — Modélisation Churn Telecom (seuil = 15)

## 1. 🎯 Contexte et objectif

**Problème métier** : prédire la probabilité qu'un client télécom résilie son abonnement (churn binaire 0/1).

**Source** : `Data/clean_data_(SEUIL=15).csv` — 89 133 clients × 116 colonnes après le filtrage SEUIL=15 (probablement une étape EDA antérieure qui a écarté certaines colonnes ou observations).

**Particularité** : **dataset équilibré** (taux churn = 50.13 %) — pas de problème de classe minoritaire, mais aussi pas de "low-hanging fruit" en F1 avec seuil 0.5.

---

## 2. 🛠️ Feature Engineering (`Feature_Engineering.ipynb`)

### Étapes appliquées

| Étape | Détail | Résultat |
|---|---|---|
| Cleaning | suppression `Customer_ID`, `Unnamed: 0`, sécurisation cible binaire | — |
| **Feature creation (11 vars)** | `rev_per_min`, `avg_call_duration`, `overage_revenue_ratio`, `overage_usage_ratio`, `drop_block_rate`, `custcare_per_min`, `monthly_rev_lifetime`, `monthly_usage_lifetime`, `models_per_phone`, `inactive_sub_ratio`, `TenureGroup` | division "safe" (NaN au dénominateur 0 → remplis par 0, raison métier : pas d'activité = ratio nul) |
| **Suppressions v1** | `AvgMonthlySpend`, `LongTermFlag`, `change_mou_relative`, `change_rev_relative`, `ServiceCount` | doublons / redondances repérés |
| **log1p (40 features)** | sur features avec `\|skew\| > 1` ET valeurs ≥ 0 | aide les modèles linéaires (régression, SVM) |
| **Frequency encoding (5)** | `crclscod`, `area`, `ethnic`, `dwllsize`, `HHstatin` (cardinalité > 6) | évite l'explosion de colonnes ; pas de leakage (vs target encoding) |
| **One-hot encoding (17)** | `marital`, `prizm_social_one`, `TenureGroup`, `dualband`, `kid0_2`, etc. | `drop_first=True` |
| **Filtre corrélation \|r\| > 0.95** | target-aware : garde la feature la + corrélée à `churn` | 18 features supprimées (`adjrev`, `cc_mou_Mean`, `adjmou`, `inonemin_Mean`, `recv_vce_Mean`, …) |

**Sortie** : `feature_engineered_data.csv` (89 133 × 116 ; cible incluse → 115 features de modélisation)

> 💡 Le **scaling n'est PAS** appliqué ici — il sera fait dans le pipeline d'entraînement avec K-Fold pour éviter la fuite des statistiques de scaling.

---

## 3. 🧱 Infrastructure partagée (`modeling_utils.py`)

Module qui unifie les 6 notebooks de modélisation autour de constantes et fonctions communes :

```
RANDOM_STATE = 42, TEST_SIZE = 0.20, N_SPLITS = 5, TARGET = 'churn'
```

**Fonctions clés** :
- `get_train_test_split()` — split 80/20 stratifié, **figé** par seed 42 → mêmes 71 306 / 17 827 lignes dans **tous** les notebooks
- `evaluate_cv()` — 5-fold stratifié, retourne ROC-AUC, F1, precision, recall, accuracy, AP, **overfit_gap** (train AUC − val AUC)
- `evaluate_test()` — métriques sur le hold-out + Brier score
- `find_optimal_threshold()` — seuil maximisant F1 sur la courbe PR
- `save_result(stage='before'|'after')` — append au CSV correspondant, dédup par `model_name`
- `save_model()` / `load_model()` — pickle `models/{name}.pkl`
- Plots : confusion matrix, ROC, PR, evaluation summary

**Convention "before/after"** : chaque modèle est évalué **deux fois** :
- `before` = hyperparamètres par défaut → quantifier le gain du tuning
- `after` = RandomizedSearchCV (~75 essais) + GridSearchCV local

---

## 4. 🪜 Pipeline 6 niveaux — résultats détaillés

### **Niveau 0 — Baselines triviales** (`modeling_level0_baseline.ipynb`)

3 stratégies `DummyClassifier` pour fixer le **plancher** :

| Strategy | CV AUC | Test AUC | Test F1 |
|---|---|---|---|
| most_frequent | 0.500 | 0.500 | 0.668 |
| stratified | 0.497 | 0.498 | 0.501 |
| uniform | 0.500 | 0.500 | 0.501 |

> Critères posés pour les niveaux ≥1 : CV AUC > 0.55, std < 0.02, overfit_gap < 0.05.

---

### **Niveau 1 — Linéaire & probabiliste** (`modeling_level1_linear.ipynb`)

Pipeline `StandardScaler → modèle` (scaling indispensable pour LogReg/LDA/NB).

| Modèle | CV AUC ± std | Test AUC | Test F1 | Overfit gap |
|---|---|---|---|---|
| **LogReg L1** ⭐ | **0.6451 ± 0.0057** | 0.6527 | 0.6175 | 0.0042 |
| LogReg L2 | 0.6451 ± 0.0056 | 0.6527 | 0.6172 | 0.0042 |
| LogReg ElasticNet | 0.6451 ± 0.0057 | 0.6527 | 0.6172 | 0.0042 |
| LDA | 0.6439 ± 0.0059 | 0.6519 | 0.6174 | 0.0043 |
| GaussianNB | 0.5890 ± 0.0077 | 0.5927 | 0.5995 | 0.0023 |

**Verdict N1** : signal présent (+14 pts vs random), aucun overfit, mais l'hypothèse d'indépendance fait perdre **5 points** à GaussianNB. Les 3 régularisations LogReg sont essentiellement équivalentes (signal pas dispersé sur features marginales).

---

### **Niveau 2 — Arbre seul + KNN** (`modeling_level2_trees_knn.ipynb`)

| Modèle | CV AUC | Test AUC | Test F1 | Overfit gap |
|---|---|---|---|---|
| **DecisionTree** ⭐ | **0.6528** | 0.6491 | 0.6307 | 0.0233 |
| KNN | 0.6209 | 0.6291 | 0.5616 | 0.0277 |
| KNN_PCA30 | 0.6053 | 0.6133 | 0.5667 | 0.0286 |

**Tuning DT** : `max_depth ∈ [3, 25]`, `min_samples_leaf ∈ [1, 100]`, `ccp_alpha ∈ [0, 0.02]`, etc. → arbre régularisé.

**Diagnostic clé** : DT bat LogReg de **+0.008 AUC** → des interactions exploitables existent → **les ensembles vont aider**. KNN souffre de la malédiction de la dimensionnalité (115 features → tous équidistants), PCA n'aide pas non plus.

> Pour KNN, tuning fait sur sous-échantillon de 15 000 lignes (CV 3-fold) puis évaluation sur full train — astuce de coût.

---

### **Niveau 3 — Bagging** (`modeling_level3_bagging.ipynb`)

| Modèle | CV AUC | Test AUC | Test F1 | Overfit gap | OOB |
|---|---|---|---|---|---|
| **RandomForest** ⭐ | **0.6864** | 0.6878 | 0.6496 | 0.275 | ~0.63 |
| ExtraTrees | 0.6795 | 0.6814 | 0.6469 | 0.302 |  — |

**Gain vs DT seul : +0.034 AUC** → **les interactions sont importantes**, le bagging décorrèle les arbres et capture mieux le signal.

> Overfit gap énorme (0.27-0.30) parce que `bootstrap=True` permet aux arbres de quasi mémoriser leur sample train → l'OOB compense, et la généralisation reste correcte sur le hold-out.

**Permutation importance (top 5 sur 5 000 lignes)** : top features identifiées (la plus importante était `eqpdays` et autres variables d'usage/contrat selon l'output de N3).

---

### **Niveau 4 — Boosting** (`modeling_level4_boosting.ipynb`)

| Modèle | CV AUC | Test AUC | Test F1 | Brier | Temps CV |
|---|---|---|---|---|---|
| **LightGBM** ⭐ | **0.6979** | 0.7019 | 0.6533 | 0.2187 | 24s |
| XGBoost | 0.6973 | 0.6996 | 0.6517 | 0.2193 | 15s |
| GradientBoosting | 0.6968 | 0.6993 | 0.6543 | 0.2195 | 244s |

**Early stopping** utilisé sur XGB et LightGBM (split interne 85/15 du train) pour identifier `n_estimators` optimal avant le RandomSearch → coupe l'overfit.

**Gain vs RF : +0.011 AUC** — boosting > bagging mais marginal. **Plafond du dataset commence à se voir**.

**SHAP & feature importance** : Top features convergentes entre XGBoost et LightGBM (~17/20 features communes dans le top 20) → signal **robuste**.

**Calibration plot N4** : tous les boosters sont **mal calibrés** (Brier ~0.22, courbes en sigmoïde S → surconfidents aux extrêmes).

---

### **Niveau 5 — Stacking + Calibration** (`modeling_level5_stacking.ipynb`) ⭐ FINAL

**Architecture** :
- 4 base learners : LightGBM + XGBoost + GradientBoosting + RandomForest
- 2 meta-learners testés : LogisticRegression vs LightGBM léger
- Calibration : isotonic + sigmoid (Platt) testées

**Stratégie computationnelle "anti-leakage"** :
1. OOF predictions via `cross_val_predict(cv=5)` — **une fois** (LGB 19s / XGB 12s / GB 247s / RF 414s, total ~12 min)
2. Fit final sur full train pour prédictions test (~5 min)
3. Tuning des metas sur les 4 features OOF (très rapide)
4. Calibration appliquée aux OOF preds du stacker (sans data leakage)

**Diagnostic corrélations entre base learners** :
- Moyenne off-diagonal : **0.9489**, min 0.92, max 0.975
- → Diversité **modérée** (pas excellente, pas mauvaise) → potentiel de gain marginal mais réel

**Résultats meta-learners** :

| Meta | CV AUC | Test AUC | Test F1 | Overfit gap |
|---|---|---|---|---|
| **LogReg** ⭐ | **0.6995 ± 0.0054** | 0.7024 | 0.6542 | **-0.00001** |
| LightGBM | 0.6991 ± 0.0053 | 0.7023 | 0.6558 | 0.0018 |

Best C de LogReg = **172** (très peu de régularisation, le meta a confiance dans les 4 features).

**Coefficients LogReg meta (révélateurs)** :
```
lgb : 1.76 (poids principal)
xgb : 1.72
gb  : 1.10
rf  : 0.11   ← RF quasi ignoré
intercept : -2.35
```
→ Le meta a appris que **RandomForest n'apporte rien** une fois qu'il a LightGBM+XGBoost. Cohérent avec le fait que RF a la plus faible AUC OOF (0.6863).

**Calibration** :

| Méthode | Brier | AUC |
|---|---|---|
| Aucune | **0.2186** | 0.7024 |
| Isotonic | 0.2186 | 0.7022 |
| Sigmoid | 0.2188 | 0.7024 |

→ **Aucun gain** (LogReg meta est déjà bien calibrée par construction). Méthode "none" retenue.

**Threshold tuning** :

| Métrique | Seuil 0.50 | Seuil 0.36 (optimal F1) |
|---|---|---|
| F1 | 0.6542 | **0.6960** (+0.042) |
| Precision | 0.6393 | 0.5748 |
| Recall | 0.6698 | **0.8820** |

→ Trade-off massif : on attrape 88 % des churners au prix d'une précision dégradée. **Pertinent** si le coût d'un faux positif est faible (ex : email/SMS de rétention).

**Livrable final** : `models/stacking_final.pkl` (249 MB ; pèse autant car il contient les 4 base learners fittés + le meta + le calibrateur encapsulés dans la classe `FittedStacker`).

---

## 5. 📊 Évolution de la performance par niveau

| Niveau | Famille | Meilleur modèle | CV AUC | Δ vs niveau précédent |
|---|---|---|---|---|
| 0 | Random | Dummy | 0.500 | — |
| 1 | Linéaire | LogReg L1 | 0.6451 | **+0.145** (le saut "ML existe") |
| 2 | Arbre seul | DecisionTree | 0.6528 | +0.008 |
| 3 | Bagging | RandomForest | 0.6864 | **+0.034** (interactions exploitées) |
| 4 | Boosting | LightGBM | 0.6979 | +0.011 |
| 5 | Stacking | Stacking_LogReg | **0.6995** | +0.0016 (plafond) |

**Plafond de performance ≈ 0.70 AUC** — caractéristique d'un dataset télécom (le churn est massivement bruité par des facteurs externes non observables : événements de vie, prix concurrents, qualité réseau perçue).

---

## 6. 💡 Insights métier et techniques

### Techniques
1. **Le boosting domine le bagging mais de peu** (+0.011 AUC) — typique des datasets équilibrés bien préparés.
2. **Le stacking apporte un gain marginal mais réel** (+0.0016) → la diversité entre boosters est faible (corr ~0.95).
3. **RandomForest est ignoré par le meta** — son signal est déjà couvert par les boosters → on pourrait livrer un stacking à 3 base learners sans perte.
4. **Calibration inutile** sur ce stacker (la LogReg meta produit naturellement des probas calibrées).
5. **Threshold tuning >>> calibration** ici — déplacer 0.5→0.36 fait gagner +0.04 F1, là où la calibration ne change rien.

### Métier
1. **Le tuning massif (RandomSearch 75 essais + GridSearch local) apporte peu** — les défauts sklearn sont déjà très proches de l'optimal (LightGBM_default à 0.6917 → tuned à 0.6979 = +0.006).
2. **L'effort de feature engineering a payé** — les 11 variables créées + log1p + filtre corrélation ont fait passer le LogReg de "limite random" à 0.6451.
3. **GaussianNB échoue** (-5 pts vs LogReg) → confirme que les features ne sont pas conditionnellement indépendantes.
4. **KNN échoue** (curse of dimensionality, 115 features) — PCA n'aide pas car l'info est distribuée.

---

## 7. 🎯 Recommandation déploiement

| Option | Modèle | Quand le choisir |
|---|---|---|
| **A — Pragmatique** | LightGBM seul + threshold tuning + calibration externe | 95 % des cas : performance proche du stacking, latence ×5 plus faible, SHAP direct, modèle de 2.7 MB |
| **B — Performance max** | `stacking_final.pkl` (Stacking_LogReg + thr=0.36) | Si chaque +0.001 AUC se traduit en CA significatif |
| **C — Réglementaire** | LogReg L1 | Si l'équipe a besoin de coefficients interprétables (compliance, défense modèle) ; sacrifice de ~3 pts AUC |

### Actions concrètes recommandées
- ✅ **Recalibrer périodiquement** (drift) — refitter isotonic sur OOF preds tous les 3 mois
- ✅ **Monitorer les 4 base learners séparément** + le stacker pour détecter qu'un base diverge
- ✅ **Conserver des seuils par segment** (jeunes contrats vs anciens) plutôt qu'un global 0.36
- ⚠️ **Ne pas faire plus de feature engineering** — l'AUC plafonne, c'est le plafond signal/bruit du dataset

---

## 8. 📁 Livrables du projet

| Fichier | Rôle |
|---|---|
| `Feature_Engineering.ipynb` (+ HTML) | génération du dataset modélisable |
| `feature_engineered_data.csv` (76 MB) | dataset prêt à l'emploi |
| `feature_engineering_metadata.json` | traçabilité des transformations |
| `modeling_utils.py` | infrastructure partagée |
| `modeling_level{0..5}_*.ipynb` (+ HTML) | 6 notebooks pédagogiques avant/après tuning |
| `modeling_results_before_hyperparameter_tuning.csv` | 18 modèles, defaults |
| `modeling_results_after_hyperparameter_tuning.csv` | 19 modèles, tunés + calibré final |
| `models/*.pkl` | 17 modèles picklés + `stacking_final.pkl` (livrable production) |

---

## 9. ⚠️ Limites et pistes futures

- **Plafond AUC ~0.70** atteint — pour aller plus loin, il faudrait des **features externes** (prix concurrents, qualité réseau mesurée, événements clients via CRM).
- **Pas de validation temporelle** — le split est aléatoire stratifié, pas chronologique. Si la donnée a une dimension temps, prévoir un walk-forward CV.
- **Test set unique** — pour des intervalles de confiance robustes, utiliser un bootstrap sur le test ou plusieurs seeds.
- **Coûts asymétriques non modélisés** — le seuil F1-optimal suppose que FP et FN ont le même coût. En pratique, ratio coût rétention / valeur client à intégrer.
