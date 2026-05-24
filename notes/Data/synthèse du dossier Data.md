```
Voilà ma synthèse complète du dossier Data/.

  📦 Dataset brut — Telecom_customer churn.csv

  - 100 000 lignes × 100 colonnes (~46 Mo, 182 Mo en mémoire)
  - Cible churn : 49.56 % → dataset déjà parfaitement équilibré (gros avantage)
  - Types : 79 numériques (69 float + 10 int) + 21 catégorielles
  - NaN : 342 969 valeurs manquantes au total. Top colonnes problématiques :

  ┌──────────────────┬────────┬────────────────────┐
  │     Colonne      │ % NaN  │        Type        │
  ├──────────────────┼────────┼────────────────────┤
  │ numbcars         │ 49.4 % │ num                │
  ├──────────────────┼────────┼────────────────────┤
  │ dwllsize         │ 38.3 % │ cat (15 modalités) │
  ├──────────────────┼────────┼────────────────────┤
  │ HHstatin         │ 37.9 % │ cat (6)            │
  ├──────────────────┼────────┼────────────────────┤
  │ ownrent          │ 33.7 % │ cat (2)            │
  ├──────────────────┼────────┼────────────────────┤
  │ dwlltype         │ 31.9 % │ cat (2)            │
  ├──────────────────┼────────┼────────────────────┤
  │ lor              │ 30.2 % │ num                │
  ├──────────────────┼────────┼────────────────────┤
  │ income           │ 25.4 % │ num                │
  ├──────────────────┼────────┼────────────────────┤
  │ adults           │ 23.0 % │ num                │
  ├──────────────────┼────────┼────────────────────┤
  │ infobase         │ 22.1 % │ cat (2)            │
  ├──────────────────┼────────┼────────────────────┤
  │ hnd_webcap       │ 10.2 % │ cat (3)            │
  ├──────────────────┼────────┼────────────────────┤
  │ prizm_social_one │  7.4 % │ cat (5)            │
  ├──────────────────┼────────┼────────────────────┤
  │ (autres)         │  < 5 % │ mixte              │
  └──────────────────┴────────┴────────────────────┘

  - 0 doublon
  - Outliers extrêmes visibles : mou_Mean max 12 207, totmou max 233 419, phones max 28, rev_Mean max 3 843 → winsorizing nécessaire.

  📖 Description.json

  Dictionnaire des 100 colonnes avec descriptions métier (ex. rev_Mean = "Mean monthly revenue", roam_Mean = "Mean number of roaming calls", eqpdays = âge équipement actuel, etc.).

  📓 Notebooks EDA (7 versions)

  Tous suivent le même plan en 49 cellules — seule la cellule SEUIL = X varie :

  0-7    : Imports + load + dimensions + résumé colonnes (type/NaN/uniques)
  9-10   : describe() num + cat + value_counts par catégorie
  12-14  : NaN summary table + heatmap+barplot des % NaN + check doublons (0)
  16-18  : Histogrammes+KDE | Boxplots | Barplots catégorielles
  20-21  : Détection outliers IQR par colonne + boxplot global normalisé (z=±3)
  23-24  : Corrélation Pearson + paires |r|>0.7
  27-31  : Imputation NaN en 3 groupes :
           G1 (>10% NaN, démographique) → flag `_was_nan` + médiane (num) / "Unknown" (cat)
           G2 (3-10% NaN, cat modéré) → mode ; avg6_* → proxy avg3_* puis médiane
           G3 (<2% NaN num) → médiane simple
  33-36  : Score outlier IQR multivarié → analyse par seuil (5/10/15/20/25/30) → choix
  37-40  : Winsorizing (clip aux bornes 1.5×IQR), sauf colonnes binaires + churn + Customer_ID
  42-43  : Re-matrice de corrélation post-cleaning + nouvelles paires fortes
  45-48  : Synthèse + export `clean_data_(SEUIL=X).csv`

  📊 COMPARAISON_EDA.md — Comparatif des 7 seuils

  ┌───────┬─────────┬──────────┬─────────┬────────────────┬──────────────────────────────┐
  │ SEUIL │ Lignes  │ % suppr. │  Churn  │ Paires |r|>0.7 │         Δ net corr.          │
  ├───────┼─────────┼──────────┼─────────┼────────────────┼──────────────────────────────┤
  │  SANS │ 100 000 │      0 % │ 49.56 % │            271 │ +56 ⚠️  artefacts winsorizing │
  ├───────┼─────────┼──────────┼─────────┼────────────────┼──────────────────────────────┤
  │     5 │  65 447 │   34.6 % │ 50.49 % │            130 │                          −85 │
  ├───────┼─────────┼──────────┼─────────┼────────────────┼──────────────────────────────┤
  │    10 │  81 240 │   18.8 % │ 50.30 % │            168 │                          −47 │
  ├───────┼─────────┼──────────┼─────────┼────────────────┼──────────────────────────────┤
  │    15 │  89 133 │   10.9 % │ 50.13 % │            179 │                          −36 │
  ├───────┼─────────┼──────────┼─────────┼────────────────┼──────────────────────────────┤
  │    20 │  92 964 │    7.0 % │ 49.92 % │            191 │                          −24 │
  ├───────┼─────────┼──────────┼─────────┼────────────────┼──────────────────────────────┤
  │    25 │  95 249 │    4.8 % │ 49.86 % │            205 │                          −10 │
  ├───────┼─────────┼──────────┼─────────┼────────────────┼──────────────────────────────┤
  │    30 │  96 813 │    3.2 % │ 49.81 % │            216 │                           +1 │
  └───────┴─────────┴──────────┴─────────┴────────────────┴──────────────────────────────┘

  → Recommandation : SEUIL = 15 ou 20 (compromis perte/nettoyage). À éviter : SANS_SUPPRESSION (artefacts) et SEUIL=5 (perd ⅓ du dataset).

  Paire la plus impactée : roam_Mean × change_rev (Δr = −0.49) — confirme que les outliers polluaient cette corrélation.

  🧹 Cleaned datasets (vérifié SEUIL=15 et 20)

  - SEUIL=15 : 89 133 × 110, 0 NaN, churn 50.13 %
  - SEUIL=20 : 92 964 × 110, 0 NaN, churn 49.92 %
  - 9 colonnes _was_nan ajoutées (flags binaires) + 1 colonne Unnamed: 0 (à nettoyer plus tard).

  🖼️  img/ (30 PNG)

  Distributions num, boxplots, heatmap NaN, scores outliers, matrice de corrélation Pearson, pairplot, fréquences pour ~22 catégorielles (HHstatin, area, marital, ethnic, kid*, ownrent, etc.).

  Wrote 2 memories (ctrl+o to expand)

⏺ Lecture du dossier Data/ complète. J'ai mémorisé : structure (100k×100, churn 49.56% → équilibré), pipeline EDA, profil NaN, et la recommandation SEUIL=15/20. Prêt à enchaîner sur l'étape suivante —
  dis-moi sur quoi.

```
