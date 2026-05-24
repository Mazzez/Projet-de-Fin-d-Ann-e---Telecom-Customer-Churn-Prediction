```
Voilà la synthèse du dossier seuil = 15 — c'est la 3ème itération, qui combine les données SEUIL=15 (de First attempt) avec la méthodologie raffinée de Sans_Seuil.

  🔄 Comparaison des 3 itérations vues jusqu'ici

  ┌───────────────────┬────────────────────────┬─────────────────────────┬───────────────────────────────────────┐
  │                   │     First attempt      │       Sans_Seuil        │              seuil = 15               │
  ├───────────────────┼────────────────────────┼─────────────────────────┼───────────────────────────────────────┤
  │ Données           │ SEUIL=15               │ SANS_SUPPRESSION        │ SEUIL=15                              │
  ├───────────────────┼────────────────────────┼─────────────────────────┼───────────────────────────────────────┤
  │ Shape FE          │ 89 133 × 116           │ 100 000 × 109           │ 89 133 × 116                          │
  ├───────────────────┼────────────────────────┼─────────────────────────┼───────────────────────────────────────┤
  │ Features          │ 115                    │ 108                     │ 115                                   │
  ├───────────────────┼────────────────────────┼─────────────────────────┼───────────────────────────────────────┤
  │ Train/Test        │ 71 306 / 17 827        │ 80 000 / 20 000         │ 71 306 / 17 827                       │
  ├───────────────────┼────────────────────────┼─────────────────────────┼───────────────────────────────────────┤
  │ Stacking bases    │ LR + RF + LGB + XGB    │ RF + GB + LGB + XGB     │ RF + GB + LGB + XGB                   │
  ├───────────────────┼────────────────────────┼─────────────────────────┼───────────────────────────────────────┤
  │ Multi-meta tuning │ Non                    │ Oui (LogReg/LGB)        │ Oui (LogReg/LGB)                      │
  ├───────────────────┼────────────────────────┼─────────────────────────┼───────────────────────────────────────┤
  │ Champion          │ LGB_calibrated_sigmoid │ LGB_calibrated_isotonic │ Stacking_LogReg_calibrated (thr=0.36) │
  ├───────────────────┼────────────────────────┼─────────────────────────┼───────────────────────────────────────┤
  │ Test AUC          │ 0.7019                 │ 0.6968                  │ 0.7024 ← meilleur                     │
  ├───────────────────┼────────────────────────┼─────────────────────────┼───────────────────────────────────────┤
  │ Test Brier        │ 0.2188                 │ 0.2199                  │ 0.2186                                │
  └───────────────────┴────────────────────────┴─────────────────────────┴───────────────────────────────────────┘

  → seuil = 15 est la meilleure des 3 itérations. Logique : il combine les bonnes données (SEUIL=15 retire les outliers extrêmes) avec la méthodologie raffinée de Sans_Seuil (before/after, multi-meta).

  📊 Résultats des 6 niveaux (after tuning)

  ┌─────┬──────────────────────────────────────────┬────────┬──────────┬─────────┬────────┐
  │ Niv │                 Champion                 │ CV AUC │ Test AUC │ Test F1 │ Brier  │
  ├─────┼──────────────────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   0 │ Dummy                                    │  0.500 │    0.500 │   0.668 │  0.499 │
  ├─────┼──────────────────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   1 │ LogReg L1                                │ 0.6451 │   0.6527 │  0.6175 │ 0.2324 │
  ├─────┼──────────────────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   2 │ DecisionTree                             │ 0.6528 │   0.6491 │  0.6307 │ 0.2323 │
  ├─────┼──────────────────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   3 │ RandomForest                             │ 0.6864 │   0.6878 │  0.6496 │ 0.2233 │
  ├─────┼──────────────────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   4 │ LightGBM                                 │ 0.6979 │   0.7019 │  0.6533 │ 0.2187 │
  ├─────┼──────────────────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │  5a │ Stacking_LogReg                          │ 0.6995 │   0.7024 │  0.6542 │ 0.2186 │
  ├─────┼──────────────────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │  5b │ Stacking_LightGBM                        │ 0.6991 │   0.7023 │  0.6558 │ 0.2189 │
  ├─────┼──────────────────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │  5c │ Stacking_LogReg_calibrated (thr=0.36) 🥇 │ 0.6995 │   0.7024 │  0.6960 │ 0.2186 │
  └─────┴──────────────────────────────────────────┴────────┴──────────┴─────────┴────────┘

  🆕 Innovations vs Sans_Seuil
  
  1. Diagnostic explicite des corrélations entre base learners : moyenne off-diagonal 0.9489 (min 0.92, max 0.975) → diversité modérée → gain potentiel marginal mais réel.
  2. Coefficients du meta LogReg encore plus parlants :
  lgb       : +1.76   ← poids principal
  xgb       : +1.72
  gb        : +1.10
  rf        : +0.11   ← QUASI IGNORÉ !
  intercept : −2.35
  2. → Le meta a appris que RandomForest n'apporte presque rien une fois LGB+XGB+GB en place. On pourrait livrer un stacking à 3 base learners sans perte.
  → vs Sans_Seuil où RF avait poids 0.39 → ici encore plus marginal.
  3. Calibration testée mais NON retenue :
  | Méthode  |  Brier |    AUC |
  |----------|--------|--------|
  | Aucune   | 0.2186 | 0.7024 |
  | Isotonic | 0.2186 | 0.7022 |
  | Sigmoid  | 0.2188 | 0.7024 |

  3. → Aucun gain car la LogReg meta produit déjà des probabilités bien calibrées par construction. Insight méthodologique fort pour le rapport.
  4. Threshold tuning >>> calibration ici :
  |           | Seuil 0.50 |      Seuil 0.36 |
  |-----------|------------|-----------------|
  | F1        |     0.6542 | 0.6960 (+0.042) |
  | Recall    |       0.67 |            0.88 |
  | Precision |       0.64 |            0.57 |

  5. Best C de la LogReg meta = 172 → très peu de régularisation, le meta a confiance dans les 4 features.

  💼 Recommandation business du rapport (3 options)

  ┌─────────────────────┬─────────────────────────────────────────┬────────────────────────────────────────────────────────────┐
  │       Option        │                 Modèle                  │                           Quand                            │
  ├─────────────────────┼─────────────────────────────────────────┼────────────────────────────────────────────────────────────┤
  │ A — Pragmatique     │ LightGBM seul + threshold + calibration │ 95 % des cas (latence ×5 plus faible, SHAP direct, 2.7 Mo) │
  ├─────────────────────┼─────────────────────────────────────────┼────────────────────────────────────────────────────────────┤
  │ B — Performance max │ stacking_final.pkl (249 Mo)             │ Si chaque +0.001 AUC compte                                │
  ├─────────────────────┼─────────────────────────────────────────┼────────────────────────────────────────────────────────────┤
  │ C — Réglementaire   │ LogReg L1                               │ Compliance/audit (sacrifice ~3 pts AUC)                    │
  └─────────────────────┴─────────────────────────────────────────┴────────────────────────────────────────────────────────────┘

  📦 Livrable
  
  - models/stacking_final.pkl (249 Mo) — Stacking_LogReg + threshold = 0.361
  - 17 modèles picklés au total (mais sans lightgbm_calibrated_*.pkl cette fois — la calibration n'a pas été retenue)

```
