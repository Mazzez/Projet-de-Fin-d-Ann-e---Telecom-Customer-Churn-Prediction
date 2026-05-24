"""
FastAPI — ESSAI Churn Dashboard API
====================================
Sert les artefacts pré-calculés du modèle de production (production_model.pkl)
au frontend React.

Démarrage :
    cd backend
    uvicorn app.main:app --reload --port 8000

Documentation interactive :
    http://localhost:8000/docs
"""
from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .schemas import (
    Campaign, CampaignAnalytics, CampaignCreate, CampaignListResponse,
    CampaignPreview, CampaignPreviewRequest, CampaignStatusUpdate, CampaignTypeInfo,
    Cohort, Customer, CustomerDetail, CustomerListResponse, FeatureImportance,
    FunnelStage, HeatmapResponse, KPIs, ModelMetrics, PRPoint, RiskBin,
    RocPoint, Segment, TrendPoint, AreaStat, UrgentAlert,
)
from . import campaigns as campaigns_svc
from .store import store


@asynccontextmanager
async def lifespan(_app: FastAPI):
    print("🚀 Loading cache...")
    store.load()
    print(f"✅ Cache loaded at {store.loaded_at}")
    print("🗃️  Init campaigns DB...")
    campaigns_svc.init_db()
    print("✅ Campaigns DB ready")
    yield
    print("👋 API shutting down")


app = FastAPI(
    title="ESSAI Churn API",
    description=(
        "API REST pour le dashboard de prédiction de churn télécom. "
        "Sert les artefacts du Stacking 5 bases (Final Model)."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    # Accepte n'importe quel localhost:* (Vite peut sauter sur 5173, 5174, 5175...
    # si le port est déjà pris) + 127.0.0.1:*
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1):\d+$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# Health
# ============================================================
@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "cacheLoadedAt": store.loaded_at,
        "modelMetrics": store.get("model_metrics"),
    }


# ============================================================
# Overview (KPI, distribution, trend, top areas, alerts)
# ============================================================
@app.get("/api/kpis", response_model=KPIs)
def get_kpis():
    return store.get("kpis")


@app.get("/api/risk-distribution", response_model=list[RiskBin])
def get_risk_distribution():
    return store.get("risk_distribution")


@app.get("/api/trend", response_model=list[TrendPoint])
def get_trend():
    return store.get("trend")


@app.get("/api/top-areas", response_model=list[AreaStat])
def get_top_areas():
    return store.get("top_areas")


@app.get("/api/urgent-alerts", response_model=list[UrgentAlert])
def get_urgent_alerts():
    return store.get("urgent_alerts")


# ============================================================
# Customers
# ============================================================
@app.get("/api/customers", response_model=CustomerListResponse)
def list_customers(
    scoreMin: float = Query(0.0, ge=0.0, le=1.0),
    scoreMax: float = Query(1.0, ge=0.0, le=1.0),
    tenureGroup: str | None = Query(None),
    area: str | None = Query(None),
    credit: Literal["with", "without"] | None = Query(None),
    search: str = "",
    sortBy: Literal[
        "churnProbability", "tenureMonths", "arpu", "eqpdays"
    ] = "churnProbability",
    sortDir: Literal["asc", "desc"] = "desc",
    limit: int = Query(20, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    items, total = store.list_customers(
        score_min=scoreMin,
        score_max=scoreMax,
        tenure_group=tenureGroup,
        area=area,
        credit=credit,
        search=search,
        sort_by=sortBy,
        sort_dir=sortDir,
        limit=limit,
        offset=offset,
    )
    return {"items": items, "total": total, "limit": limit, "offset": offset}


@app.get("/api/customers/{customer_id}", response_model=CustomerDetail)
def get_customer(customer_id: str):
    c = store.get_customer(customer_id)
    if c is None:
        raise HTTPException(status_code=404, detail=f"Client {customer_id} introuvable")
    return c


@app.get("/api/areas", response_model=list[str])
def get_areas():
    return store.list_areas()


# ============================================================
# Model insights
# ============================================================
@app.get("/api/model/metrics", response_model=ModelMetrics)
def get_model_metrics():
    return store.get("model_metrics")


@app.get("/api/model/roc-curve", response_model=list[RocPoint])
def get_roc_curve():
    return store.get("roc_curve")


@app.get("/api/model/pr-curve", response_model=list[PRPoint])
def get_pr_curve():
    return store.get("pr_curve")


@app.get("/api/model/feature-importance", response_model=list[FeatureImportance])
def get_feature_importance():
    return store.get("feature_importance")


# ============================================================
# Cohorts
# ============================================================
@app.get("/api/cohorts", response_model=list[Cohort])
def get_cohorts():
    return store.get("cohorts")


@app.get("/api/cohorts/heatmap", response_model=HeatmapResponse)
def get_heatmap():
    return store.get("heatmap")


@app.get("/api/cohorts/funnel", response_model=list[FunnelStage])
def get_funnel():
    return store.get("funnel")


@app.get("/api/cohorts/segments", response_model=list[Segment])
def get_segments():
    return store.get("segments")


# ============================================================
# Campaigns (SQLite persistance + types + ROI)
# ============================================================
@app.get("/api/campaigns/types", response_model=list[CampaignTypeInfo])
def get_campaign_types():
    return [
        {
            "code": ct["code"],
            "label": ct["label"],
            "description": ct["description"],
            "costPerCustomer": ct["cost_per_customer"],
            "expectedRetentionLift": ct["expected_retention_lift"],
            "defaultMessage": ct["default_message"],
            "channelIcon": ct["channel_icon"],
        }
        for ct in campaigns_svc.CAMPAIGN_TYPES.values()
    ]


@app.post("/api/campaigns/preview", response_model=CampaignPreview)
def preview_campaign(payload: CampaignPreviewRequest):
    """Estime coût + ROI sans créer la campagne (pour le wizard)."""
    try:
        ct = campaigns_svc.get_campaign_type(payload.type)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    customers = [
        c for c in store.get("customers") if c["customerId"] in payload.customerIds
    ]
    roi = campaigns_svc.estimate_roi(customers, ct)
    return {
        "type": payload.type,
        "nCustomers": len(payload.customerIds),
        **roi,
    }


@app.post("/api/campaigns", response_model=Campaign, status_code=201)
def create_campaign(payload: CampaignCreate):
    customers = [
        c for c in store.get("customers") if c["customerId"] in payload.customerIds
    ]
    try:
        return campaigns_svc.create_campaign(
            type_code=payload.type,
            customer_ids=payload.customerIds,
            customers=customers,
            message=payload.message,
            notes=payload.notes,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/campaigns", response_model=CampaignListResponse)
def list_campaigns(
    status: str | None = None,
    type: str | None = None,
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    items, total = campaigns_svc.list_campaigns(
        status=status, type_code=type, limit=limit, offset=offset,
    )
    return {"items": items, "total": total}


@app.get("/api/campaigns/analytics", response_model=CampaignAnalytics)
def campaigns_analytics():
    return campaigns_svc.analytics()


@app.get("/api/campaigns/{campaign_id}", response_model=Campaign)
def get_campaign(campaign_id: str):
    c = campaigns_svc.get_campaign(campaign_id)
    if c is None:
        raise HTTPException(status_code=404, detail=f"Campagne {campaign_id} introuvable")
    return c


@app.patch("/api/campaigns/{campaign_id}/status", response_model=Campaign)
def patch_campaign_status(campaign_id: str, payload: CampaignStatusUpdate):
    try:
        c = campaigns_svc.update_status(campaign_id, payload.status)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    if c is None:
        raise HTTPException(status_code=404, detail=f"Campagne {campaign_id} introuvable")
    return c


@app.post("/api/campaigns/{campaign_id}/cancel", response_model=Campaign)
def cancel_campaign(campaign_id: str):
    try:
        c = campaigns_svc.cancel_campaign(campaign_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    if c is None:
        raise HTTPException(status_code=404, detail=f"Campagne {campaign_id} introuvable")
    return c
