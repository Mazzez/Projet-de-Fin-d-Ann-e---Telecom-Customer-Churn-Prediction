```
 - Meta = LogisticRegression — défaut → RandomizedSearch sur C → GridSearch local + affichage des poids des base learners (coefs interprétables)                                                       
                                                                                                                                                                                                          
  - Meta = LightGBM léger — défaut → RandomizedSearch contraint (num_leaves 5–31, min_child_samples 20–200 pour éviter overfit sur 4 features) → GridSearch local                                       
                                                                                                                                                                                                          
  - comparaison — sélectionne le meta gagnant par CV ROC-AUC                                                                                                                                            
                                                                  

```
