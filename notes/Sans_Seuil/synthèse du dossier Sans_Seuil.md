```
Voilà ma synthèse du dossier Sans_Seuil — c'est une deuxième itération méthodologiquement plus rigoureuse que First attempt, mais sur les données SANS suppression d'outliers.

  🔄 Différences clés avec First attempt

  ┌───────────────────────────────────┬─────────────────────────────┬──────────────────────────────────────────────────────────┐
  │                                   │        First attempt        │                        Sans_Seuil                        │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Données source                    │ clean_data.csv (SEUIL=15)   │ clean_data_(SANS_SUPPRESSION).csv                        │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Shape avant FE                    │ 89 133 × 109                │ 100 000 × 109                                            │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Shape après FE                    │ 89 133 × 116 (115 features) │ 100 000 × 109 (108 features)                             │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Features supprimées (corr filter) │ 18                          │ 25 (plus agressif)                                       │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ log1p sur                         │ 40 features                 │ 54 features                                              │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Train / Test                      │ 71 306 / 17 827             │ 80 000 / 20 000                                          │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ RandomSearch trials               │ 50                          │ 75                                                       │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ CSV de résultats                  │ 1 fichier                   │ 2 fichiers (before + after tuning) ← demandé par le prof │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Stacking bases                    │ 4 (LR, RF, LGB, XGB)        │ 4 (RF, GB, LGB, XGB) — pas de LR                         │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Meta-learner                      │ LogReg fixe                 │ 2 candidats tunés (LogReg vs LightGBM)                   │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Champion                          │ LGB_calibrated_sigmoid      │ LGB_calibrated_isotonic                                  │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Test AUC                          │ 0.7019                      │ 0.6968                                                   │
  ├───────────────────────────────────┼─────────────────────────────┼──────────────────────────────────────────────────────────┤
  │ Test Brier                        │ 0.2188                      │ 0.2199                                                   │
  └───────────────────────────────────┴─────────────────────────────┴──────────────────────────────────────────────────────────┘

  📊 Résultats des 6 niveaux (after tuning)

  ┌─────┬────────────────────────────┬────────┬──────────┬────────┐
  │ Niv │          Champion          │ CV AUC │ Test AUC │ Brier  │
  ├─────┼────────────────────────────┼────────┼──────────┼────────┤
  │   0 │ Dummy                      │ 0.5025 │   0.5028 │ 0.4971 │
  ├─────┼────────────────────────────┼────────┼──────────┼────────┤
  │   1 │ LogReg L2                  │ 0.6423 │   0.6451 │ 0.2341 │
  ├─────┼────────────────────────────┼────────┼──────────┼────────┤
  │   2 │ DecisionTree               │ 0.6489 │   0.6457 │ 0.2327 │
  ├─────┼────────────────────────────┼────────┼──────────┼────────┤
  │   3 │ RandomForest               │ 0.6836 │   0.6825 │ 0.2245 │
  ├─────┼────────────────────────────┼────────┼──────────┼────────┤
  │   4 │ LightGBM                   │ 0.6953 │   0.6936 │ 0.2209 │
  ├─────┼────────────────────────────┼────────┼──────────┼────────┤
  │   5 │ LGB_calibrated_isotonic 🥇 │ 0.6969 │   0.6968 │ 0.2199 │
  └─────┴────────────────────────────┴────────┴──────────┴────────┘

  🆕 Nouveautés méthodologiques par rapport à First attempt

  1. Comparaison "before vs after tuning" explicite — quantifie le ROI du tuning par modèle :
    - DecisionTree : +0.099 AUC (énorme — défaut sklearn = overfit total)
    - KNN : +0.067, ExtraTrees : +0.033
    - Boosters : +0.006 à +0.017 (faibles — déjà bien réglés par défaut)
    - Linéaires/NB/LDA : +0.000 (plafond intrinsèque atteint)
  2. Tuning du meta-learner du stacking — comparaison de 4 candidats :
  | Meta                      |  CV AUC |
  |---------------------------|---------|
  | LogReg tuned (C=11.66) ⭐ | 0.69730 |
  | LogReg default            | 0.69728 |
  | LightGBM tuned            | 0.69698 |
  | LightGBM default          | 0.69647 |

  2. → Insight : "keep the meta simple" confirmé empiriquement. Tuning meta = +0.00002 AUC (nul). Avec 4 features (les probas), LogReg suffit.
  3. Ablation 5 vs 4 bases — retirer LogReg L2 ne change rien (signal redondant avec les boosters).
  4. Coefficients du meta transparents :
  lgb : +1.662  (plus gros poids — confirme winner du N4)
  xgb : +1.566
  gb  : +1.143
  rf  : +0.390  (4× plus faible que les boosters)
  5. Score composite (0.5×AUC_norm + 0.5×Brier_inv_norm) pour le choix final → isotonic gagne (meilleur Brier).

  ⚠️  Constat crucial : Sans_Seuil performe MOINS BIEN que SEUIL=15

  ┌───────────────────────────────┬────────────────────────────────────────────────────┬──────────┬────────────┐
  │           Itération           │                      Données                       │ Test AUC │ Test Brier │
  ├───────────────────────────────┼────────────────────────────────────────────────────┼──────────┼────────────┤
  │ First attempt (SEUIL=15)      │ 89 133 lignes (avec winsorizing après suppression) │   0.7019 │     0.2188 │
  ├───────────────────────────────┼────────────────────────────────────────────────────┼──────────┼────────────┤
  │ Sans_Seuil (SANS_SUPPRESSION) │ 100 000 lignes (winsorizing seul)                  │   0.6968 │     0.2199 │
  └───────────────────────────────┴────────────────────────────────────────────────────┴──────────┴────────────┘

  Δ test AUC = −0.0051 alors qu'on a +12 % de données. Cela confirme empiriquement ce que COMPARAISON_EDA.md prédisait : sans suppression d'outliers, le winsorizing seul crée 70 corrélations parasites
  qui dégradent le signal. L'outlier removal a eu un vrai effet positif sur la modélisation.

  💼 Recommandation business du rapport

  - Seuil F1-optimal = 0.3455 → ciblage 80 % de la base, recall = 90.4 %, precision = 55.7 %
  - Gain vs ciblage aléatoire : +12.3 % d'efficacité marketing à effort de contact identique (~980 churners supplémentaires identifiés)
  - Modèle déployé : models/production_model.pkl (= lightgbm_calibrated_isotonic.pkl)

```
