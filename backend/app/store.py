"""In-memory store : charge le cache JSON au démarrage et expose des helpers."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

# datetime/timezone gardés pour _synth_usage_history

CACHE_DIR = Path(__file__).resolve().parent.parent / "cache"


class CacheStore:
    """Charge tous les fichiers JSON du cache au démarrage et les conserve en RAM."""

    def __init__(self, cache_dir: Path = CACHE_DIR):
        self.cache_dir = cache_dir
        self._data: dict[str, Any] = {}
        self._loaded_at: str | None = None

    # ------------------------------------------------------------------
    # Loading
    # ------------------------------------------------------------------
    def load(self) -> None:
        if not self.cache_dir.exists():
            raise FileNotFoundError(
                f"Cache introuvable : {self.cache_dir}\n"
                f"Exécute d'abord : cd backend && python -m app.build_cache"
            )

        files = [
            "model_metrics", "roc_curve", "pr_curve", "feature_importance",
            "customers", "shap_contributions", "kpis", "risk_distribution",
            "cohorts", "heatmap", "top_areas", "trend", "funnel", "segments",
            "urgent_alerts",
        ]
        missing = []
        for name in files:
            path = self.cache_dir / f"{name}.json"
            if not path.exists():
                missing.append(name)
                continue
            with open(path, encoding="utf-8") as f:
                self._data[name] = json.load(f)

        if missing:
            raise FileNotFoundError(
                f"Cache incomplet, fichiers manquants : {missing}\n"
                f"Reconstruis avec : cd backend && python -m app.build_cache"
            )

        self._loaded_at = datetime.now(timezone.utc).isoformat()

    # ------------------------------------------------------------------
    # Generic accessor
    # ------------------------------------------------------------------
    def get(self, key: str):
        if key not in self._data:
            raise KeyError(f"Cache key not loaded: {key}")
        return self._data[key]

    @property
    def loaded_at(self) -> str | None:
        return self._loaded_at

    # ------------------------------------------------------------------
    # Customer helpers
    # ------------------------------------------------------------------
    def list_customers(
        self,
        score_min: float = 0.0,
        score_max: float = 1.0,
        tenure_group: str | None = None,
        area: str | None = None,
        credit: str | None = None,  # 'with' | 'without' | None
        search: str = "",
        sort_by: str = "churnProbability",
        sort_dir: str = "desc",
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[dict], int]:
        customers = self._data["customers"]

        def keep(c: dict) -> bool:
            if not (score_min <= c["churnProbability"] <= score_max):
                return False
            if tenure_group and c["tenureGroup"] != tenure_group:
                return False
            if area and c["area"] != area:
                return False
            if credit == "with" and not c["creditCard"]:
                return False
            if credit == "without" and c["creditCard"]:
                return False
            if search and search.lower() not in c["customerId"].lower():
                return False
            return True

        filtered = [c for c in customers if keep(c)]
        reverse = sort_dir == "desc"
        try:
            filtered.sort(key=lambda c: c[sort_by], reverse=reverse)
        except KeyError:
            pass

        total = len(filtered)
        return filtered[offset: offset + limit], total

    def get_customer(self, customer_id: str) -> dict | None:
        for c in self._data["customers"]:
            if c["customerId"] == customer_id:
                detail = dict(c)
                detail["riskFactorContribution"] = (
                    self._data["shap_contributions"].get(customer_id, [])
                )
                detail["usageHistory"] = _synth_usage_history(c)
                return detail
        return None

    def list_areas(self) -> list[str]:
        return sorted({c["area"] for c in self._data["customers"]})



# ============================================================
# Historique d'usage synthétique (12 derniers mois, déterministe par client)
# ============================================================
def _synth_usage_history(c: dict) -> list[dict]:
    months = [
        "juin 24", "juil. 24", "août 24", "sept. 24", "oct. 24", "nov. 24",
        "déc. 24", "janv. 25", "févr. 25", "mars 25", "avr. 25", "mai 25",
    ]
    # Trajectoire dégradée si churnish, stable sinon
    churnish = c["churnProbability"] >= 0.5
    base_mou = c["monthlyUsage"]
    base_rev = c["arpu"]
    base_drop = 1.5 if churnish else 0.8
    seed = sum(ord(x) for x in c["customerId"]) % 997

    out = []
    for i, m in enumerate(months):
        decay = (1 - i * 0.04) if churnish else (1 + ((seed + i) % 7 - 3) * 0.01)
        noise = ((seed * (i + 1)) % 31 - 15) * 0.6
        out.append({
            "month": m,
            "mou": round(max(0, base_mou * decay + noise), 1),
            "revenue": round(max(0, base_rev * decay + noise * 0.05), 1),
            "dropBlockRate": round(max(0, base_drop + (i * 0.12 if churnish else (seed % 5 - 2) * 0.05)), 2),
        })
    return out


# Singleton chargé à l'import
store = CacheStore()
