"""
modeling_utils.py
=================
Module utilitaire partagé entre tous les notebooks de modélisation
(03_baseline → 08_stacking).

Contient :
- DATA_PATH, RESULTS_PATH_BEFORE/AFTER, MODELS_DIR : chemins standardisés
- load_data()                         : charge le dataset feature-engineered
- get_train_test_split()              : split stratifié reproductible (80/20)
- evaluate_cv()                       : CV 5-fold stratifié + toutes métriques
- evaluate_test()                     : évaluation finale sur le hold-out
- save_result(stage='before'|'after') : ajoute une ligne au CSV correspondant
- load_results(stage='before'|'after'): charge le CSV correspondant
- save_model()                        : pickle d'un modèle entraîné
- plot_confusion_matrix()             : matrice de confusion stylisée
- plot_roc_curve()                    : courbe ROC
- plot_pr_curve()                     : courbe Precision-Recall
- find_optimal_threshold()            : seuil maximisant F1

Usage dans un notebook :
    from modeling_utils import *
    X_train, X_test, y_train, y_test = get_train_test_split()

    # Baseline (avant tuning)
    cv0 = evaluate_cv(model_default, X_train, y_train, name='LogReg_default')
    t0  = evaluate_test(model_default, X_test, y_test, name='LogReg_default')
    save_result({**cv0, **t0, 'level': 1}, stage='before')

    # Après tuning
    cv1 = evaluate_cv(best_model, X_train, y_train, name='LogReg')
    t1  = evaluate_test(best_model, X_test, y_test, name='LogReg')
    save_result({**cv1, **t1, 'level': 1}, stage='after')
"""
from __future__ import annotations

import json
import pickle
import time
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split

# ============================================================
# Configuration globale
# ============================================================
RANDOM_STATE = 42
TEST_SIZE = 0.20
N_SPLITS = 5
TARGET = 'churn'

# Chemins (relatifs au dossier où les notebooks sont lancés)
DATA_PATH = Path('feature_engineered_data.csv')
RESULTS_PATH_BEFORE = Path('modeling_results_before_hyperparameter_tuning.csv')
RESULTS_PATH_AFTER  = Path('modeling_results_after_hyperparameter_tuning.csv')
MODELS_DIR = Path('models')
MODELS_DIR.mkdir(exist_ok=True)


def _resolve_results_path(stage: str) -> Path:
    """Retourne le bon chemin CSV selon l'étape ('before' ou 'after')."""
    stage = stage.lower()
    if stage == 'before':
        return RESULTS_PATH_BEFORE
    if stage == 'after':
        return RESULTS_PATH_AFTER
    raise ValueError(f"stage doit être 'before' ou 'after', reçu : {stage!r}")

# Style des plots
sns.set_theme(style='whitegrid')
plt.rcParams['figure.dpi'] = 100


# ============================================================
# Chargement des données
# ============================================================
def load_data(verbose: bool = True) -> pd.DataFrame:
    """Charge le dataset feature-engineered."""
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Dataset introuvable : {DATA_PATH}\n"
            f"Lance d'abord le notebook Feature_Engineering.ipynb."
        )
    df = pd.read_csv(DATA_PATH)
    if verbose:
        print(f'✅ Dataset chargé : {df.shape[0]:,} lignes × {df.shape[1]:,} colonnes')
        print(f'   Taux de churn : {df[TARGET].mean():.4f}')
        print(f'   NaN restants  : {int(df.isna().sum().sum())}')
    return df


def get_train_test_split(verbose: bool = True):
    """Split stratifié reproductible 80/20."""
    df = load_data(verbose=False)
    X = df.drop(columns=[TARGET])
    y = df[TARGET].astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=TEST_SIZE,
        stratify=y,
        random_state=RANDOM_STATE
    )

    if verbose:
        print(f'📐 Split réalisé (random_state={RANDOM_STATE}, stratifié) :')
        print(f'   Train : {X_train.shape[0]:,} lignes ({y_train.mean():.4f} churn)')
        print(f'   Test  : {X_test.shape[0]:,} lignes ({y_test.mean():.4f} churn)')

    return X_train, X_test, y_train, y_test


# ============================================================
# Évaluation CV
# ============================================================
def evaluate_cv(
    model,
    X,
    y,
    name: str = 'model',
    cv: int = N_SPLITS,
    verbose: bool = True
) -> dict:
    """
    Évalue un modèle via CV stratifiée et retourne toutes les métriques.

    Métriques calculées (mean ± std sur les folds) :
    - roc_auc, f1, precision, recall, accuracy, average_precision
    """
    skf = StratifiedKFold(n_splits=cv, shuffle=True, random_state=RANDOM_STATE)

    scoring = {
        'roc_auc': 'roc_auc',
        'f1': 'f1',
        'precision': 'precision',
        'recall': 'recall',
        'accuracy': 'accuracy',
        'avg_precision': 'average_precision',
    }

    t0 = time.time()
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        cv_res = cross_validate(
            model, X, y,
            cv=skf,
            scoring=scoring,
            n_jobs=-1,
            return_train_score=True
        )
    cv_time = time.time() - t0

    out = {
        'model_name': name,
        'cv_time_sec': round(cv_time, 2),
        'cv_roc_auc_mean': cv_res['test_roc_auc'].mean(),
        'cv_roc_auc_std':  cv_res['test_roc_auc'].std(),
        'cv_f1_mean':      cv_res['test_f1'].mean(),
        'cv_f1_std':       cv_res['test_f1'].std(),
        'cv_precision_mean': cv_res['test_precision'].mean(),
        'cv_recall_mean':    cv_res['test_recall'].mean(),
        'cv_accuracy_mean':  cv_res['test_accuracy'].mean(),
        'cv_avg_precision_mean': cv_res['test_avg_precision'].mean(),
        # Overfit gap (train vs val)
        'cv_train_roc_auc_mean': cv_res['train_roc_auc'].mean(),
        'cv_overfit_gap_roc_auc': cv_res['train_roc_auc'].mean() - cv_res['test_roc_auc'].mean(),
    }

    if verbose:
        print(f'\n📊 Cross-validation results — {name}')
        print(f'   ROC-AUC   : {out["cv_roc_auc_mean"]:.4f} ± {out["cv_roc_auc_std"]:.4f}')
        print(f'   F1        : {out["cv_f1_mean"]:.4f} ± {out["cv_f1_std"]:.4f}')
        print(f'   Precision : {out["cv_precision_mean"]:.4f}')
        print(f'   Recall    : {out["cv_recall_mean"]:.4f}')
        print(f'   Accuracy  : {out["cv_accuracy_mean"]:.4f}')
        print(f'   AP        : {out["cv_avg_precision_mean"]:.4f}')
        print(f'   Overfit gap (AUC train-val) : {out["cv_overfit_gap_roc_auc"]:+.4f}')
        print(f'   Temps CV  : {cv_time:.1f}s')

    return out


# ============================================================
# Évaluation finale sur test set
# ============================================================
def evaluate_test(
    model,
    X_test,
    y_test,
    name: str = 'model',
    threshold: float = 0.5,
    verbose: bool = True
) -> dict:
    """
    Évalue un modèle entraîné sur le hold-out test.
    Le modèle doit déjà être .fit() sur le training set complet.
    """
    # Predictions
    if hasattr(model, 'predict_proba'):
        y_proba = model.predict_proba(X_test)[:, 1]
    else:
        # Fallback pour les modèles sans predict_proba (ex: LinearSVC)
        y_proba = model.decision_function(X_test)
        # Normalisation min-max pour ROC AUC
        y_proba = (y_proba - y_proba.min()) / (y_proba.max() - y_proba.min() + 1e-9)

    y_pred = (y_proba >= threshold).astype(int)

    out = {
        'test_roc_auc':       roc_auc_score(y_test, y_proba),
        'test_f1':            f1_score(y_test, y_pred),
        'test_precision':     precision_score(y_test, y_pred, zero_division=0),
        'test_recall':        recall_score(y_test, y_pred),
        'test_accuracy':      accuracy_score(y_test, y_pred),
        'test_avg_precision': average_precision_score(y_test, y_proba),
        'test_brier':         brier_score_loss(y_test, y_proba),
        'test_threshold':     threshold,
    }

    if verbose:
        print(f'\n🎯 Test set results — {name} (threshold={threshold:.2f})')
        print(f'   ROC-AUC   : {out["test_roc_auc"]:.4f}')
        print(f'   F1        : {out["test_f1"]:.4f}')
        print(f'   Precision : {out["test_precision"]:.4f}')
        print(f'   Recall    : {out["test_recall"]:.4f}')
        print(f'   Accuracy  : {out["test_accuracy"]:.4f}')
        print(f'   AP        : {out["test_avg_precision"]:.4f}')
        print(f'   Brier     : {out["test_brier"]:.4f}  (plus bas = mieux calibré)')

    return out


# ============================================================
# Threshold tuning
# ============================================================
def find_optimal_threshold(
    model,
    X,
    y,
    metric: str = 'f1',
    verbose: bool = True
) -> tuple[float, float]:
    """
    Trouve le seuil optimal sur la courbe precision-recall pour maximiser F1.
    Retourne (threshold_optimal, score_optimal).
    """
    if hasattr(model, 'predict_proba'):
        y_proba = model.predict_proba(X)[:, 1]
    else:
        y_proba = model.decision_function(X)
        y_proba = (y_proba - y_proba.min()) / (y_proba.max() - y_proba.min() + 1e-9)

    precisions, recalls, thresholds = precision_recall_curve(y, y_proba)
    # F1 pour chaque threshold (sauf le dernier qui n'a pas de threshold)
    f1_scores = 2 * precisions[:-1] * recalls[:-1] / (precisions[:-1] + recalls[:-1] + 1e-9)
    best_idx = int(np.argmax(f1_scores))
    best_threshold = float(thresholds[best_idx])
    best_f1 = float(f1_scores[best_idx])

    if verbose:
        print(f'\n🎚️ Seuil optimal (F1) : {best_threshold:.4f}')
        print(f'   F1 au seuil 0.50    : {f1_score(y, (y_proba >= 0.5).astype(int)):.4f}')
        print(f'   F1 au seuil optimal : {best_f1:.4f}')
        print(f'   Precision au seuil  : {precisions[best_idx]:.4f}')
        print(f'   Recall au seuil     : {recalls[best_idx]:.4f}')

    return best_threshold, best_f1


# ============================================================
# Sauvegarde des résultats
# ============================================================
def save_result(result_dict: dict, stage: str = 'after', append: bool = True) -> None:
    """
    Ajoute une ligne au CSV de résultats correspondant à `stage`.

    Parameters
    ----------
    result_dict : dict
        Dictionnaire de métriques à sauvegarder (doit contenir 'model_name').
    stage : {'before', 'after'}
        - 'before' → modèle avec hyperparamètres par défaut (avant tuning)
        - 'after'  → modèle après RandomizedSearch + GridSearch
    append : bool
        Si True (défaut), append au fichier existant. Sinon, écrase.

    Si le fichier n'existe pas, il est créé.
    """
    path = _resolve_results_path(stage)
    df_row = pd.DataFrame([result_dict])

    if append and path.exists():
        df_existing = pd.read_csv(path)
        # Si un modèle avec le même nom existe déjà, on le remplace
        if 'model_name' in df_existing.columns and result_dict.get('model_name') in df_existing['model_name'].values:
            df_existing = df_existing[df_existing['model_name'] != result_dict['model_name']]
            print(f"ℹ️  Résultat existant pour '{result_dict['model_name']}' remplacé dans {path.name}.")
        df_out = pd.concat([df_existing, df_row], ignore_index=True)
    else:
        df_out = df_row

    df_out.to_csv(path, index=False)
    print(f"💾 Résultat sauvegardé dans {path.name}  (total: {len(df_out)} modèles)")


def load_results(stage: str = 'after') -> pd.DataFrame:
    """
    Charge le tableau cumulé des résultats pour l'étape demandée.

    Parameters
    ----------
    stage : {'before', 'after'}
    """
    path = _resolve_results_path(stage)
    if not path.exists():
        return pd.DataFrame()
    return pd.read_csv(path)


def save_model(model, name: str) -> Path:
    """Pickle d'un modèle entraîné dans models/{name}.pkl."""
    path = MODELS_DIR / f'{name}.pkl'
    with open(path, 'wb') as f:
        pickle.dump(model, f)
    print(f'💾 Modèle sauvegardé : {path}')
    return path


def load_model(name: str):
    """Charge un modèle pickle depuis models/{name}.pkl."""
    path = MODELS_DIR / f'{name}.pkl'
    with open(path, 'rb') as f:
        return pickle.load(f)


# ============================================================
# Visualisations
# ============================================================
def plot_confusion_matrix(y_true, y_pred, name: str = 'Model', ax=None):
    """Matrice de confusion stylisée."""
    cm = confusion_matrix(y_true, y_pred)
    cm_pct = cm / cm.sum() * 100

    if ax is None:
        fig, ax = plt.subplots(figsize=(5, 4))

    annotations = np.array([
        [f'{cm[i, j]:,}\n({cm_pct[i, j]:.1f}%)' for j in range(2)]
        for i in range(2)
    ])

    sns.heatmap(
        cm, annot=annotations, fmt='', cmap='Blues',
        xticklabels=['No churn', 'Churn'],
        yticklabels=['No churn', 'Churn'],
        cbar=False, ax=ax
    )
    ax.set_xlabel('Predicted')
    ax.set_ylabel('Actual')
    ax.set_title(f'Confusion Matrix — {name}')
    return ax


def plot_roc_curve(y_true, y_proba, name: str = 'Model', ax=None):
    """Courbe ROC."""
    fpr, tpr, _ = roc_curve(y_true, y_proba)
    auc_val = roc_auc_score(y_true, y_proba)

    if ax is None:
        fig, ax = plt.subplots(figsize=(5, 4))

    ax.plot(fpr, tpr, lw=2, label=f'{name} (AUC = {auc_val:.4f})')
    ax.plot([0, 1], [0, 1], 'k--', lw=1, alpha=0.5, label='Random')
    ax.set_xlabel('False Positive Rate')
    ax.set_ylabel('True Positive Rate')
    ax.set_title('ROC Curve')
    ax.legend(loc='lower right')
    return ax


def plot_pr_curve(y_true, y_proba, name: str = 'Model', ax=None):
    """Courbe Precision-Recall."""
    precisions, recalls, _ = precision_recall_curve(y_true, y_proba)
    ap = average_precision_score(y_true, y_proba)

    if ax is None:
        fig, ax = plt.subplots(figsize=(5, 4))

    ax.plot(recalls, precisions, lw=2, label=f'{name} (AP = {ap:.4f})')
    baseline = y_true.mean() if hasattr(y_true, 'mean') else np.mean(y_true)
    ax.axhline(baseline, color='k', linestyle='--', lw=1, alpha=0.5,
               label=f'Baseline ({baseline:.3f})')
    ax.set_xlabel('Recall')
    ax.set_ylabel('Precision')
    ax.set_title('Precision-Recall Curve')
    ax.legend(loc='lower left')
    return ax


def plot_evaluation_summary(model, X_test, y_test, name: str = 'Model', threshold: float = 0.5):
    """3 plots côte-à-côte : ROC, PR, Confusion Matrix."""
    if hasattr(model, 'predict_proba'):
        y_proba = model.predict_proba(X_test)[:, 1]
    else:
        y_proba = model.decision_function(X_test)
        y_proba = (y_proba - y_proba.min()) / (y_proba.max() - y_proba.min() + 1e-9)
    y_pred = (y_proba >= threshold).astype(int)

    fig, axes = plt.subplots(1, 3, figsize=(15, 4))
    plot_roc_curve(y_test, y_proba, name=name, ax=axes[0])
    plot_pr_curve(y_test, y_proba, name=name, ax=axes[1])
    plot_confusion_matrix(y_test, y_pred, name=name, ax=axes[2])
    plt.tight_layout()
    return fig


print("✅ modeling_utils.py chargé")
print(f"   RANDOM_STATE = {RANDOM_STATE}")
print(f"   TEST_SIZE    = {TEST_SIZE}")
print(f"   N_SPLITS     = {N_SPLITS}")
print(f"   DATA_PATH    = {DATA_PATH}")
