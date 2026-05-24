```
  Niveau 0 (Dummies)

  - Sauvegardés dans les deux fichiers (boucle for stage in ['before', 'after']) → ils servent de référence baseline dans toutes les comparaisons.

  Niveaux 1 → 4 — pour chaque modèle, structure standardisée :

  ┌────────────┬──────────────────────────────────────────────────┬──────────────────────────────────────┐
  │   Étape    │                     Contenu                      │          Fichier de sortie           │
  ├────────────┼──────────────────────────────────────────────────┼──────────────────────────────────────┤
  │ 🧪 Étape 0 │ Évaluation baseline (hyperparamètres par défaut) │ ..._before_hyperparameter_tuning.csv │
  ├────────────┼──────────────────────────────────────────────────┼──────────────────────────────────────┤
  │ 🔍 Étape 1 │ RandomizedSearchCV (~75 essais)                 │ —                                    │
  ├────────────┼──────────────────────────────────────────────────┼──────────────────────────────────────┤
  │ 🔍 Étape 2 │ GridSearchCV local                               │ —                                    │
  ├────────────┼──────────────────────────────────────────────────┼──────────────────────────────────────┤
  │ 🎯 Final   │ Évaluation du meilleur modèle                    │ ..._after_hyperparameter_tuning.csv  │
  └────────────┴──────────────────────────────────────────────────┴──────────────────────────────────────┘

  ▎ Pour XGBoost et LightGBM, l'early stopping devient l'Étape 1 (et RandomSearch/GridSearch deviennent Étape 2/3) car il sert à borner n_estimators.

  Modèles avec baseline ajoutée :

  - Niveau 1 : LogReg L2, L1, ElasticNet, GaussianNB, LDA (5)
  - Niveau 2 : DecisionTree, KNN (KNN_PCA n'a pas de "default" séparé car c'est juste KNN+PCA)
  - Niveau 3 : RandomForest, ExtraTrees
  - Niveau 4 : GradientBoosting, XGBoost, LightGBM

  📊 Résultat final attendu

  Quand tu auras tout exécuté, tu auras deux fichiers :
  - modeling_results_before_hyperparameter_tuning.csv : Dummies + 12 modèles avec hyperparamètres par défaut
  - modeling_results_after_hyperparameter_tuning.csv : Dummies + 12 modèles tunés


```
