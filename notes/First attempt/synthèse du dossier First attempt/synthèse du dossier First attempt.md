```
 J'ai parcouru tout le dossier First attempt. C'est une itération complète et rigoureuse du projet, organisée selon la méthode Complexity Ladder (incremental complexity).

  🏗️  Architecture

  First attempt/
  ├── modeling_utils.py              # module partagé (split, CV, métriques, plots)
  ├── Feature_Engineering.ipynb      # FE v2 (correctifs sur la v1)
  ├── 03_modeling_level0_baseline    # DummyClassifier
  ├── 04_modeling_level1_linear      # LogReg L1/L2/EN, NB, LDA
  ├── 05_modeling_level2_trees_knn   # DT, KNN, KNN+PCA
  ├── 06_modeling_level3_bagging     # RF, ExtraTrees
  ├── 07_modeling_level4_boosting    # GB, XGBoost, LightGBM (+SHAP)
  ├── 08_modeling_level5_stacking    # Stacking + Calibration
  ├── feature_engineered_data.csv    # 89 133 × 116 (115 features + churn)
  ├── modeling_results.csv           # tableau cumulé des 17 modèles
  ├── models/                        # 20 fichiers .pkl + CHAMPION_FINAL.pkl
  ├── img/                           # plots par niveau
  ├── Rapport_Telecom_Churn_Project.md  # rapport complet 950 lignes
  ├── plan de modeling.txt           # méthodologie
  └── niveau {0,1,2,3,4,5}.txt       # analyses détaillées par niveau

  ⚙️  Setup commun (modeling_utils.py)

  - Données : clean_data.csv (SEUIL=15) → FE v2 → feature_engineered_data.csv (115 features)
  - Split : stratifié 80/20, random_state=42 → 71 306 train / 17 827 test
  - CV : StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
  - Métriques tracées : ROC-AUC, F1, Precision, Recall, Accuracy, Average Precision, Brier, overfit gap
  - Tuning : RandomizedSearch (~50 essais) → GridSearch local (affinage)

  🛠️  Feature Engineering v2 (avec correctifs sur v1)

  11 features créées :
  - rev_per_min, avg_call_duration
  - overage_revenue_ratio, overage_usage_ratio
  - drop_block_rate, custcare_per_min
  - monthly_rev_lifetime, monthly_usage_lifetime
  - models_per_phone, inactive_sub_ratio
  - TenureGroup (4 groupes : 0_12, 12_24, 24_36, 36_plus)
  
  5 supprimées (v1 → v2) : AvgMonthlySpend (doublon), LongTermFlag (redondant), change_*_relative (relativité de relativité), ServiceCount (sémantique cassée).

  Encodage hybride :
  - Frequency encoding (cardinalité > 6) : crclscod (53 modalités), area (19), ethnic (17), dwllsize (16), HHstatin (7)
  - One-Hot drop_first (≤ 6) : 17 variables (marital, prizm_social_one, TenureGroup, dualband, etc.) 

  Autres traitements :
  - log1p sur 40 features avec |skew| > 1
  - Filtre corrélation target-aware (|r| > 0.95) → 18 features supprimées
  - 0 NaN, 115 features finales

  📊 Résultats des 6 niveaux

  ┌─────┬───────────────────────────┬────────┬──────────┬─────────┬───────────┬──────────────┐
  │ Niv │         Champion          │ CV AUC │ Test AUC │ Test F1 │    Gap    │  Δ vs prev   │
  ├─────┼───────────────────────────┼────────┼──────────┼─────────┼───────────┼──────────────┤
  │   0 │ Dummy_most_frequent       │ 0.5000 │   0.5000 │  0.6678 │     0.000 │ — (plancher) │
  ├─────┼───────────────────────────┼────────┼──────────┼─────────┼───────────┼──────────────┤
  │   1 │ LogReg L1                 │ 0.6451 │   0.6527 │  0.6175 │ +0.004 ✅ │    +0.145 🚀 │
  ├─────┼───────────────────────────┼────────┼──────────┼─────────┼───────────┼──────────────┤
  │   2 │ DecisionTree              │ 0.6528 │   0.6491 │  0.6307 │ +0.023 ✅ │    +0.008 🟡 │
  ├─────┼───────────────────────────┼────────┼──────────┼─────────┼───────────┼──────────────┤
  │   3 │ RandomForest              │ 0.6864 │   0.6878 │  0.6496 │ +0.275 ⚠️  │    +0.034 🟢 │
  ├─────┼───────────────────────────┼────────┼──────────┼─────────┼───────────┼──────────────┤
  │   4 │ LightGBM                  │ 0.6974 │   0.7020 │  0.6547 │ +0.186 ⚠️  │    +0.011 🟡 │
  ├─────┼───────────────────────────┼────────┼──────────┼─────────┼───────────┼──────────────┤
  │   5 │ LGB_calibrated_sigmoid 🥇 │ 0.6989 │   0.7019 │  0.6555 │    +0.178 │   +0.0015 🛑 │
  └─────┴───────────────────────────┴────────┴──────────┴─────────┴───────────┴──────────────┘

  🏆 Champion final
  
  - LGB_calibrated_sigmoid (LightGBM + Platt calibration)
  - Test ROC-AUC = 0.7019 | F1 = 0.6555 | Brier = 0.2188
  - Threshold optimal = 0.356 → F1 monte à 0.6970 (Recall ~91 %)
  - Sauvé dans models/CHAMPION_FINAL.pkl

  🔍 Top features identifiées (cohérentes RF + LR L1 + SHAP)

  - ⬆ churn : eqpdays (équipement vieux), totcalls, avg_call_duration, change_mou
  - ⬇ churn : monthly_usage_lifetime, months, TenureGroup_12_24/24_36, monthly_rev_lifetime

  ⚠️  Points faibles identifiés

  1. Plafond ~0.70 AUC — le churn dépend de facteurs hors-données (concurrence, événements de vie)
  2. Overfitting massif RF/Extra Trees (gap train-val +0.27/+0.30) — bagging masque la variance
  3. Stacking décevant — +0.0011 AUC pour 56× plus lent (les boosters convergent trop)
  4. KNN catastrophique (n_neighbors=108) — malédiction de la dimensionnalité (115 features)

  🎯 Lien avec le cours

  - ✅ Stratified K-Fold appliqué partout (cours sessions 6-7)
  - ✅ Grid + Random Search combinés (cours sessions 6-7)
  - ✅ ROC/AUC comme métrique principale + threshold tuning (cours)
  - ✅ Bias-variance explicitement mesuré à chaque niveau (overfit gap)
  - ✅ Tous les modèles vus en cours sont testés : LR, DT, KNN, SVM (absent), RF, GB, XGBoost, AdaBoost (absent)
  - ❌ SMOTE non utilisé — justifié car classes équilibrées (49.56 %)
  - ❌ AdaBoost et SVM non testés (absents du Niveau 4)

```
