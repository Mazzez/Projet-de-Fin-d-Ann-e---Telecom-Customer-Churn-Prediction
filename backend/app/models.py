"""
FittedStacker — classe partagée avec le notebook Production_Model.ipynb.

Cette classe doit être disponible sous deux chemins d'import :
1. backend.app.models.FittedStacker (pour le backend)
2. __main__.FittedStacker (pour dépickler le production_model.pkl
   qui a été sauvegardé depuis un notebook où la classe était en __main__)

Le module register_pickle_compat() règle le 2e cas.
"""
from __future__ import annotations

import sys
import numpy as np
from sklearn.base import BaseEstimator, ClassifierMixin


class FittedStacker(BaseEstimator, ClassifierMixin):
    """Stacker entraîné sklearn-compatible, prêt pour la production."""

    def __init__(
        self,
        base_estimators,
        meta,
        calibrator=None,
        calib_method: str = "none",
        selected_features=None,
        threshold: float = 0.5,
    ):
        self.base_estimators_ = base_estimators
        self.meta_ = meta
        self.calibrator_ = calibrator
        self.calib_method_ = calib_method
        self.selected_features_ = selected_features
        self.threshold_ = threshold
        self.classes_ = np.array([0, 1])

    def _select(self, X):
        if self.selected_features_ is not None:
            return X[self.selected_features_]
        return X

    def _meta_features(self, X):
        Xs = self._select(X)
        return np.column_stack([
            est.predict_proba(Xs)[:, 1] for est in self.base_estimators_.values()
        ])

    def predict_proba(self, X):
        meta_X = self._meta_features(X)
        proba1 = self.meta_.predict_proba(meta_X)[:, 1]
        if self.calib_method_ == "isotonic":
            proba1 = self.calibrator_.transform(proba1)
        elif self.calib_method_ == "sigmoid":
            proba1 = self.calibrator_.predict_proba(proba1.reshape(-1, 1))[:, 1]
        proba1 = np.clip(proba1, 0, 1)
        return np.column_stack([1 - proba1, proba1])

    def predict(self, X):
        return (self.predict_proba(X)[:, 1] >= self.threshold_).astype(int)

    def fit(self, X, y):
        return self


def register_pickle_compat() -> None:
    """Rend FittedStacker disponible sous __main__ pour dépickler le modèle
    sauvegardé depuis un notebook Jupyter."""
    sys.modules["__main__"].FittedStacker = FittedStacker
