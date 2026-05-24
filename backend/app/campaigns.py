"""
campaigns.py
============
Gestion des campagnes de rétention avec persistance SQLite,
types de canaux (SMS/Email/Appel/Multi), et calcul de ROI estimé.

ROI estimé par client :
    p_save        = lift × churn_probability
    revenue_saved = p_save × ARPU_mensuel × horizon_mois (12 par défaut)

ROI total :
    total_cost    = n_clients × cost_per_customer
    total_saved   = Σ revenue_saved
    net_roi       = (total_saved - total_cost) / total_cost
"""
from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BACKEND_DIR / "campaigns.db"
RETENTION_HORIZON_MONTHS = 12

# ============================================================
# Types de campagnes (config)
# ============================================================
CAMPAIGN_TYPES: dict[str, dict[str, Any]] = {
    "sms": {
        "code": "sms",
        "label": "SMS",
        "description": "Message texte court — large couverture, faible engagement",
        "cost_per_customer": 0.05,
        "expected_retention_lift": 0.10,
        "default_message": (
            "Bonjour, profitez d'une offre exclusive : -20% sur votre prochain "
            "forfait. Validité 14 jours. Réponse STOP pour ne plus recevoir."
        ),
        "channel_icon": "send",
    },
    "email": {
        "code": "email",
        "label": "Email",
        "description": "Email personnalisé — coût quasi nul, faible taux d'ouverture",
        "cost_per_customer": 0.01,
        "expected_retention_lift": 0.05,
        "default_message": (
            "Bonjour, en tant que client fidèle, bénéficiez de notre offre "
            "découverte : 1 mois offert sur votre nouveau forfait. "
            "Voir conditions sur votre espace client."
        ),
        "channel_icon": "info",
    },
    "call": {
        "code": "call",
        "label": "Appel téléphonique",
        "description": "Conseiller dédié — fort engagement, coût élevé",
        "cost_per_customer": 8.00,
        "expected_retention_lift": 0.30,
        "default_message": (
            "Script : présenter offre personnalisée, écouter les besoins, "
            "proposer renouvellement matériel subventionné si équipement > 1 an."
        ),
        "channel_icon": "phone",
    },
    "multi": {
        "code": "multi",
        "label": "Multi-canal",
        "description": "Séquence email → SMS → appel si pas de réponse",
        "cost_per_customer": 2.50,
        "expected_retention_lift": 0.22,
        "default_message": (
            "Séquence automatisée : email J0 avec offre, relance SMS J3, "
            "appel conseiller J7 si pas de clic ni de réponse."
        ),
        "channel_icon": "layout",
    },
}


def get_campaign_type(code: str) -> dict[str, Any]:
    if code not in CAMPAIGN_TYPES:
        raise ValueError(f"Type de campagne inconnu : {code}")
    return CAMPAIGN_TYPES[code]


# ============================================================
# Base de données
# ============================================================
def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, detect_types=sqlite3.PARSE_DECLTYPES)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    DB_PATH.parent.mkdir(exist_ok=True)
    with _connect() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS campaigns (
                campaign_id TEXT PRIMARY KEY,
                type TEXT NOT NULL,
                status TEXT NOT NULL,
                customer_ids TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL,
                sent_at TEXT,
                completed_at TEXT,
                cancelled_at TEXT,
                cost_per_customer REAL NOT NULL,
                total_cost REAL NOT NULL,
                estimated_revenue_saved REAL NOT NULL,
                estimated_roi REAL NOT NULL,
                notes TEXT
            )
        """)
        conn.commit()


# ============================================================
# Helpers
# ============================================================
def _next_id(conn: sqlite3.Connection) -> str:
    row = conn.execute("SELECT COUNT(*) AS n FROM campaigns").fetchone()
    return f"CMP-{(row['n'] + 1):06d}"


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    d = dict(row)
    d["customerIds"] = json.loads(d.pop("customer_ids"))
    # Renames snake_case -> camelCase pour le contrat API
    d["campaignId"] = d.pop("campaign_id")
    d["createdAt"] = d.pop("created_at")
    d["sentAt"] = d.pop("sent_at")
    d["completedAt"] = d.pop("completed_at")
    d["cancelledAt"] = d.pop("cancelled_at")
    d["costPerCustomer"] = d.pop("cost_per_customer")
    d["totalCost"] = d.pop("total_cost")
    d["estimatedRevenueSaved"] = d.pop("estimated_revenue_saved")
    d["estimatedRoi"] = d.pop("estimated_roi")
    return d


# ============================================================
# ROI calculation
# ============================================================
def estimate_roi(
    customers: list[dict[str, Any]],
    campaign_type: dict[str, Any],
    horizon_months: int = RETENTION_HORIZON_MONTHS,
) -> dict[str, float]:
    """Calcule le ROI estimé pour une campagne.

    Pour chaque client :
        p_save        = lift × churn_probability
        revenue_saved = p_save × ARPU × horizon_months

    Total :
        cost          = n × cost_per_customer
        net_roi       = (saved - cost) / cost
    """
    lift = float(campaign_type["expected_retention_lift"])
    cost_per_customer = float(campaign_type["cost_per_customer"])

    total_saved = 0.0
    for c in customers:
        p = float(c.get("churnProbability", 0))
        arpu = float(c.get("arpu", 0))
        total_saved += lift * p * arpu * horizon_months

    n = len(customers)
    total_cost = n * cost_per_customer
    net = total_saved - total_cost
    roi = (net / total_cost) if total_cost > 0 else 0.0

    return {
        "totalCost": round(total_cost, 2),
        "estimatedRevenueSaved": round(total_saved, 2),
        "estimatedNet": round(net, 2),
        "estimatedRoi": round(roi, 3),
    }


# ============================================================
# CRUD
# ============================================================
def create_campaign(
    type_code: str,
    customer_ids: list[str],
    customers: list[dict[str, Any]],
    message: str | None = None,
    notes: str | None = None,
) -> dict[str, Any]:
    if not customer_ids:
        raise ValueError("customerIds ne peut pas être vide")

    ct = get_campaign_type(type_code)
    if message is None or not message.strip():
        message = ct["default_message"]

    roi = estimate_roi(customers, ct)

    with _connect() as conn:
        cid = _next_id(conn)
        now = _now_iso()
        conn.execute(
            """
            INSERT INTO campaigns (
                campaign_id, type, status, customer_ids, message,
                created_at, sent_at, completed_at, cancelled_at,
                cost_per_customer, total_cost, estimated_revenue_saved,
                estimated_roi, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                cid, type_code, "pending", json.dumps(customer_ids), message,
                now, None, None, None,
                ct["cost_per_customer"], roi["totalCost"],
                roi["estimatedRevenueSaved"], roi["estimatedRoi"], notes,
            ),
        )
        conn.commit()
        return _row_to_dict(
            conn.execute("SELECT * FROM campaigns WHERE campaign_id = ?", (cid,)).fetchone()
        )


def list_campaigns(
    status: str | None = None,
    type_code: str | None = None,
    limit: int = 100,
    offset: int = 0,
) -> tuple[list[dict[str, Any]], int]:
    where = []
    params: list[Any] = []
    if status:
        where.append("status = ?")
        params.append(status)
    if type_code:
        where.append("type = ?")
        params.append(type_code)
    where_sql = "WHERE " + " AND ".join(where) if where else ""

    with _connect() as conn:
        total = conn.execute(f"SELECT COUNT(*) AS n FROM campaigns {where_sql}", params).fetchone()["n"]
        rows = conn.execute(
            f"SELECT * FROM campaigns {where_sql} ORDER BY created_at DESC LIMIT ? OFFSET ?",
            [*params, limit, offset],
        ).fetchall()
        return [_row_to_dict(r) for r in rows], total


def get_campaign(campaign_id: str) -> dict[str, Any] | None:
    with _connect() as conn:
        row = conn.execute(
            "SELECT * FROM campaigns WHERE campaign_id = ?", (campaign_id,),
        ).fetchone()
        return _row_to_dict(row) if row else None


def update_status(campaign_id: str, new_status: str) -> dict[str, Any] | None:
    """Transitionne le statut + timestamps appropriés."""
    valid_transitions = {
        "pending": {"sending", "cancelled"},
        "sending": {"completed", "cancelled"},
        "completed": set(),
        "cancelled": set(),
    }
    with _connect() as conn:
        row = conn.execute("SELECT * FROM campaigns WHERE campaign_id = ?", (campaign_id,)).fetchone()
        if not row:
            return None
        current = row["status"]
        if new_status not in valid_transitions[current]:
            raise ValueError(
                f"Transition invalide : {current} → {new_status}. "
                f"Autorisées : {valid_transitions[current] or 'aucune'}"
            )

        now = _now_iso()
        sets = ["status = ?"]
        params: list[Any] = [new_status]
        if new_status == "sending":
            sets.append("sent_at = ?")
            params.append(now)
        elif new_status == "completed":
            sets.append("completed_at = ?")
            params.append(now)
            if not row["sent_at"]:
                sets.append("sent_at = ?")
                params.append(now)
        elif new_status == "cancelled":
            sets.append("cancelled_at = ?")
            params.append(now)

        params.append(campaign_id)
        conn.execute(
            f"UPDATE campaigns SET {', '.join(sets)} WHERE campaign_id = ?", params,
        )
        conn.commit()
        return _row_to_dict(
            conn.execute("SELECT * FROM campaigns WHERE campaign_id = ?", (campaign_id,)).fetchone()
        )


def cancel_campaign(campaign_id: str) -> dict[str, Any] | None:
    return update_status(campaign_id, "cancelled")


# ============================================================
# Analytics
# ============================================================
def analytics() -> dict[str, Any]:
    """Statistiques agrégées pour la page Analytics."""
    with _connect() as conn:
        rows = conn.execute("SELECT * FROM campaigns").fetchall()

    campaigns = [_row_to_dict(r) for r in rows]
    by_type: dict[str, dict[str, Any]] = {}
    by_status: dict[str, int] = {}
    total_cost = 0.0
    total_saved = 0.0
    total_customers = 0

    for c in campaigns:
        by_status[c["status"]] = by_status.get(c["status"], 0) + 1
        # Exclure les cancelled du total $$$
        if c["status"] != "cancelled":
            total_cost += c["totalCost"]
            total_saved += c["estimatedRevenueSaved"]
            total_customers += len(c["customerIds"])

        slot = by_type.setdefault(c["type"], {
            "type": c["type"],
            "count": 0,
            "totalCustomers": 0,
            "totalCost": 0.0,
            "totalSaved": 0.0,
            "avgRoi": 0.0,
        })
        slot["count"] += 1
        if c["status"] != "cancelled":
            slot["totalCustomers"] += len(c["customerIds"])
            slot["totalCost"] += c["totalCost"]
            slot["totalSaved"] += c["estimatedRevenueSaved"]

    for slot in by_type.values():
        if slot["totalCost"] > 0:
            slot["avgRoi"] = round((slot["totalSaved"] - slot["totalCost"]) / slot["totalCost"], 3)
        slot["totalCost"] = round(slot["totalCost"], 2)
        slot["totalSaved"] = round(slot["totalSaved"], 2)

    total_net = total_saved - total_cost
    total_roi = (total_net / total_cost) if total_cost > 0 else 0.0

    return {
        "totalCampaigns": len(campaigns),
        "totalCustomersTargeted": total_customers,
        "totalCost": round(total_cost, 2),
        "totalEstimatedSaved": round(total_saved, 2),
        "totalEstimatedNet": round(total_net, 2),
        "overallRoi": round(total_roi, 3),
        "byStatus": by_status,
        "byType": list(by_type.values()),
    }
