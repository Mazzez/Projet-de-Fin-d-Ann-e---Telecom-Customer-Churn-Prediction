```
 Voilà la synthèse de seuil = 20 — la 4ème itération.

  🔄 Comparaison des 4 itérations

  ┌───────────────────┬───────────────────┬────────────────────┬──────────────────────────────────┬─────────────────────────────┐
  │                   │   First attempt   │     Sans_Seuil     │            seuil = 15            │         seuil = 20          │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Données           │ SEUIL=15          │ SANS_SUPPR         │ SEUIL=15                         │ SEUIL=20                    │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Shape FE          │ 89 133 × 116      │ 100 000 × 109      │ 89 133 × 116                     │ 92 964 × 113                │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Features modèles  │ 115               │ 108                │ 115                              │ 112                         │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Train / Test      │ 71 306 / 17 827   │ 80 000 / 20 000    │ 71 306 / 17 827                  │ 74 371 / 18 593             │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Dropped (corr)    │ 18                │ 25                 │ 18                               │ 21                          │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ log1p             │ 40                │ 54                 │ 40                               │ 43                          │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Champion          │ LGB_calib_sigmoid │ LGB_calib_isotonic │ Stacking_LogReg_calib (thr=0.36) │ Stacking_final (thr=0.343)  │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Test AUC          │ 0.7019            │ 0.6968             │ 0.7024 ← best                    │ 0.6978                      │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Test Brier        │ 0.2188            │ 0.2199             │ 0.2186                           │ 0.2199                      │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Test F1 (opt thr) │ 0.6970            │ 0.6892             │ 0.6960                           │ 0.6924                      │
  ├───────────────────┼───────────────────┼────────────────────┼──────────────────────────────────┼─────────────────────────────┤
  │ Reco déploiement  │ LightGBM          │ LGB_calib_isotonic │ Stacking ou LGB (3-tier)         │ XGBoost seul + thr=0.343 ⚠️  │
  └───────────────────┴───────────────────┴────────────────────┴──────────────────────────────────┴─────────────────────────────┘

  → seuil = 20 se classe 3ème des 4 itérations (devant Sans_Seuil mais derrière les deux SEUIL=15). Confirmation que SEUIL=15 reste le meilleur compromis.

  📊 Résultats des 6 niveaux (after tuning)

  ┌─────┬───────────────────────────────┬────────┬──────────┬─────────┬────────┐
  │ Niv │           Champion            │ CV AUC │ Test AUC │ Test F1 │ Brier  │
  ├─────┼───────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   0 │ Dummy                         │  0.500 │    0.500 │   0.666 │  0.499 │
  ├─────┼───────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   1 │ LogReg L1                     │ 0.6457 │   0.6433 │  0.6102 │ 0.2346 │
  ├─────┼───────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   2 │ DecisionTree                  │ 0.6511 │   0.6462 │  0.5933 │ 0.2328 │
  ├─────┼───────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   3 │ RandomForest                  │ 0.6858 │   0.6832 │  0.6435 │ 0.2244 │
  ├─────┼───────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   4 │ LightGBM                      │ 0.6976 │   0.6958 │  0.6442 │ 0.2202 │
  ├─────┼───────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │   5 │ Stacking_final                │ 0.6993 │   0.6978 │  0.6476 │ 0.2199 │
  ├─────┼───────────────────────────────┼────────┼──────────┼─────────┼────────┤
  │  5* │ Stacking_final + thr=0.343 🥇 │ 0.6993 │   0.6978 │  0.6924 │ 0.2199 │
  └─────┴───────────────────────────────┴────────┴──────────┴─────────┴────────┘

  🆕 Innovations vs seuil = 15

  1. Test explicite du passthrough=True (le meta voit les 113 features brutes en plus des 4 OOF preds) :
  LogReg L2                      → 0.6994 OOF AUC
  LogReg L2 + passthrough=True  → 0.6688 OOF AUC ← chute brutale (−0.031 !)
  1. → Insight fort : le meta-learner se noie dans les 113 features brutes. Les base learners ont déjà extrait l'essentiel. Ne JAMAIS utiliser passthrough sur ce dataset.
  2. Recalibration testée explicitement et REJETÉE (contraire à First attempt) :
  | Variante         |  Brier |    AUC |
  |------------------|--------|--------|
  | Stacking brut 🥇 | 0.2199 | 0.6978 |
  | + sigmoid        | 0.2240 | 0.6834 |
  | + isotonic       | 0.2240 | 0.6833 |

  2. → La recalibration dégrade les deux métriques. Le stacking était déjà mieux calibré que les bases learners individuels.
  3. Matrice de corrélation OOF des 4 base learners explicitement publiée :
             xgb    lgb    gbm    rf
  xgboost   1.000  0.971  0.965  0.915
  lightgbm  0.971  1.000  0.964  0.924
  gbm       0.965  0.964  1.000  0.919
  rf        0.915  0.924  0.919  1.000
  3. → Les 3 boosters sont quasi-redondants (0.96-0.97). Seul RF apporte ~8 % de diversité — insuffisant pour gain significatif.
  4. Renversement de la recommandation par rapport à seuil = 15 :
    - seuil = 15 livre le stacking_final.pkl (249 Mo, ~62 min de CV)
    - seuil = 20 recommande XGBoost seul (3 Mo, 16 s) + threshold 0.343
    - Justification : gain stacking = +0.0012 AUC pour ×230 le temps d'entraînement → "invisible en prod"

  💡 Insights "ce qui n'a (presque) rien apporté"

  1. Stacking : +0.0012 AUC vs XGBoost pour ×230 en temps
  2. Recalibration : dégrade Brier et AUC
  3. KNN : overfit massif (gap > 0.38), perf < LogReg pour 200× le coût
  4. Passthrough : effondre le meta de 0.6994 → 0.6688
  5. GaussianNB : hypothèse d'indépendance violée (-5 pts vs LogReg)

  🎯 Recommandation seuil par cas business

  ┌─────────────────────────────────┬───────────┬─────────────────┐
  │               Cas               │   Seuil   │     Logique     │
  ├─────────────────────────────────┼───────────┼─────────────────┤
  │ Campagne coûteuse (50 €/client) │ 0.55-0.65 │ Haute precision │
  ├─────────────────────────────────┼───────────┼─────────────────┤
  │ Email/SMS low-cost              │ 0.30-0.40 │ Haut recall     │
  ├─────────────────────────────────┼───────────┼─────────────────┤
  │ Score d'alerte service client   │     0.343 │ F1-optimal      │
  └─────────────────────────────────┴───────────┴─────────────────┘

```
