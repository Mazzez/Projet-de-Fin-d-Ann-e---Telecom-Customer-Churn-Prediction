# 📊 Comparaison des 7 notebooks EDA — Telecom Customer Churn

> **Contexte** : 7 notebooks EDA strictement identiques, sauf au niveau de l'**étape 8️⃣ (gestion des outliers)** où le seuil du score IQR multivarié varie : `SANS_SUPPRESSION`, `SEUIL=5`, `10`, `15`, `20`, `25`, `30`.
> Le score IQR multivarié = nombre de colonnes pour lesquelles la ligne dépasse `Q1 − 1.5·IQR` ou `Q3 + 1.5·IQR`. Une ligne est supprimée si `score ≥ SEUIL`.
> Toutes les autres étapes (imputation NaN, winsorizing, corrélations) sont identiques.

---

## 1️⃣ Tableau récapitulatif global

| Notebook | SEUIL | Lignes après | Supprimées | % supprimé | Taux churn final | Cols winsorisées (traitées / affectées) | Valeurs cappées |
|---|---:|---:|---:|---:|---:|---:|---:|
| `EDA_(SANS_SUPPRESSION)` | — | **100 000** | 0 | 0.00 % | 49.56 % | 74 / 73 | **558 865** |
| `EDA_(SEUIL=5)`  | 5  | **65 447**  | 34 553 | **34.55 %** | 50.49 % | 68 / 66 | 258 529 |
| `EDA_(SEUIL=10)` | 10 | **81 240**  | 18 760 | 18.76 %     | 50.30 % | 74 / 73 | 355 832 |
| `EDA_(SEUIL=15)` | 15 | **89 133**  | 10 867 | 10.87 %     | 50.13 % | 74 / 73 | 414 400 |
| `EDA_(SEUIL=20)` | 20 | **92 964**  |  7 036 |  7.04 %     | 49.92 % | 74 / 73 | 457 057 |
| `EDA_(SEUIL=25)` | 25 | **95 249**  |  4 751 |  4.75 %     | 49.86 % | 74 / 73 | 486 135 |
| `EDA_(SEUIL=30)` | 30 | **96 813**  |  3 187 |  3.19 %     | 49.81 % | 74 / 73 | 488 619 |

> 💡 La même analyse comparative apparaît à l'identique au début de l'étape 8 dans tous les notebooks (cellule 35) — seule la décision finale (cellule 36) change.

---

## 2️⃣ Impact sur le **taux de churn**

| SEUIL | % churn parmi supprimés | Taux churn avant | Taux churn après | Δ (pp) |
|---:|---:|---:|---:|---:|
| —   | —     | 49.56 % | 49.56 % | +0.00 |
| 5   | 47.8 % | 49.56 % | **50.49 %** | +0.93 |
| 10  | 46.3 % | 49.56 % | 50.30 % | +0.74 |
| 15  | 44.9 % | 49.56 % | 50.13 % | +0.57 |
| 20  | 44.8 % | 49.56 % | 49.92 % | +0.36 |
| 25  | 43.5 % | 49.56 % | 49.86 % | +0.30 |
| 30  | 42.0 % | 49.56 % | 49.81 % | +0.25 |

**Lecture :**
- Plus le seuil est sévère (faible), plus la proportion de churners parmi les supprimés est élevée → on supprime plus de signal de churn.
- Mais comme on supprime aussi des non-churners, le taux global **augmente légèrement** dans tous les cas.
- L'équilibre des classes (~50/50) est **préservé** quel que soit le seuil → bonne nouvelle pour la modélisation.

---

## 3️⃣ Impact sur la **matrice de corrélation** (étape 9️⃣)

Référence : la matrice initiale (avant nettoyage) contient **215 paires** avec `|r| ≥ 0.7`.

| Notebook | Paires fortes APRÈS | Paires disparues (artefacts) | Nouvelles paires | Δ net |
|---|---:|---:|---:|---:|
| `SANS_SUPPRESSION` | **271** | 14 | **70** | **+56** ⚠️ |
| `SEUIL=5`  | **130** | **96** | 11 | −85 |
| `SEUIL=10` | 168 | 62 | 15 | −47 |
| `SEUIL=15` | 179 | 51 | 15 | −36 |
| `SEUIL=20` | 191 | 42 | 18 | −24 |
| `SEUIL=25` | 205 | 32 | 22 | −10 |
| `SEUIL=30` | **216** | 31 | 32 | +1 |

**Lectures importantes :**
- 🚨 **`SANS_SUPPRESSION` : pathologique** — le winsorizing seul *crée* 70 nouvelles corrélations fortes (artefacts d'écrêtement). C'est le pire scénario pour identifier les vraies relations.
- ✅ **`SEUIL=5` : nettoyage le plus agressif** — élimine 96 artefacts mais perd ⅓ des données.
- ⚖️ **`SEUIL=15` à `SEUIL=20`** : compromis idéal — élimine 42–51 artefacts pour 7–11 % de pertes.
- ❌ **`SEUIL=30` : trop laxiste** — quasiment équivalent à ne rien supprimer (216 ≈ 215).

---

## 4️⃣ Top corrélations les plus affectées par le nettoyage

La paire la plus impactée est **toujours la même** dans les 7 notebooks :

> `roam_Mean × change_rev` : **Δr = −0.49**

…ce qui confirme que les corrélations entre roaming et variation de revenu sont fortement biaisées par les outliers (utilisateurs marginaux à comportement extrême).

| Rang | SEUIL=5 (top 5) | SEUIL=15 (top 5) | SEUIL=30 (top 5) |
|---|---|---|---|
| 1 | roam_Mean × change_rev (−0.49) | roam_Mean × change_rev (−0.49) | roam_Mean × change_rev (−0.49) |
| 2 | ovrrev_Mean × avg3rev (−0.38) | roam_Mean × change_mou (−0.26) | roam_Mean × change_mou (−0.27) |
| 3 | vceovr_Mean × avg3rev (−0.37) | rev_Mean × change_rev (−0.24) | rev_Mean × change_rev (−0.26) |
| 4 | ovrmou_Mean × avg3rev (−0.37) | vceovr_Mean × avg3rev (−0.21) | rev_Mean × roam_Mean (−0.17) |
| 5 | rev_Mean × ovrrev_Mean (−0.37) | ovrrev_Mean × avg3rev (−0.21) | blck_vce_Mean × unan_vce_Mean (+0.17) |

**Lecture :**
- À `SEUIL=5`, les Δr sont **deux fois plus grands** qu'à `SEUIL=30` → preuve que l'effet "outlier" est concentré dans les valeurs les plus extrêmes (haut score IQR).
- Les variables `ovr*` (overage), `rev_Mean`, `roam_Mean` apparaissent systématiquement → ce sont les colonnes les plus polluées par des valeurs atypiques.

---

## 5️⃣ Recommandation finale

| Critère | Meilleur choix |
|---|---|
| **Élimination maximale des artefacts de corrélation** | SEUIL=5 (96 artefacts éliminés) |
| **Préservation maximale de l'information** | SANS_SUPPRESSION |
| **Compromis perte de données / nettoyage** | **SEUIL=15 à 20** |
| **Stabilité du taux de churn (~50/50)** | Tous (variation max +0.93 pp à SEUIL=5) |

### 🎯 Choix recommandé : **SEUIL = 15 ou 20**
- Perte de données acceptable : **7–11 %** (vs 34 % pour SEUIL=5)
- Nettoyage significatif : **42–51 artefacts** de corrélation éliminés
- Effet sur l'équilibre des classes négligeable : taux churn final 49.9–50.1 %
- Évite le piège de `SANS_SUPPRESSION` qui ajoute *56 corrélations parasites* via le winsorizing seul.

### 🚫 À éviter
- **`SANS_SUPPRESSION`** : produit plus d'artefacts qu'il n'en élimine (+56 paires).
- **`SEUIL=5`** : perte d'⅓ du dataset, dont 47.8 % de churners → réduit la puissance statistique.
- **`SEUIL=30`** : trop conservateur, quasi-équivalent à ne pas nettoyer (Δ net = +1).

---

## 6️⃣ Structure commune des 7 notebooks

Tous suivent le même plan en 10 étapes (49 cellules) :
1. Imports & configuration
2. Chargement & inspection initiale
3. Statistiques descriptives
4. Analyse des valeurs manquantes
5. Distribution des variables
6. Détection des outliers (IQR + Z-score)
7. Corrélations & relations entre variables
8. Traitement des valeurs manquantes (imputation médiane/mode + 9 flags `_was_nan`)
9. **Gestion des outliers — étape qui varie** (SEUIL différent + winsorizing identique)
10. Réévaluation des corrélations (données nettoyées)
11. Synthèse & conclusions + export `clean_data_(...).csv`

Les paramètres invariants :
- `342 969` valeurs manquantes initiales sur **43 colonnes**
- **9 flags binaires** `_was_nan` créés pour les variables démographiques (numbcars, dwllsize, HHstatin, ownrent, dwlltype, lor, income, adults)
- **0 doublon** dans le dataset
- Dimensions initiales : **100 000 × 100** → finales : **N × 109** (+9 flags)
