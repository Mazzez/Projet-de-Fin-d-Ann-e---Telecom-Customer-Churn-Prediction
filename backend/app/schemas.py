"""Pydantic response schemas — contrat API frontend ↔ backend."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

# ============================================================
# Customer
# ============================================================
TenureGroup = Literal["0_12", "12_24", "24_36", "36_plus"]
RiskBand = Literal["low", "low-med", "med", "high", "very-high"]
AlertType = Literal["high", "med", "info"]


class Customer(BaseModel):
    customerId: str
    churnProbability: float
    churnPrediction: int
    actualChurn: int | None = None
    tenureMonths: int
    tenureGroup: TenureGroup
    arpu: float
    area: str
    plan: str
    maritalStatus: str
    creditCard: bool
    eqpdays: int
    monthlyUsage: int
    topRiskFactor: str


class FeatureContribution(BaseModel):
    feature: str
    impact: float


class CustomerDetail(Customer):
    riskFactorContribution: list[FeatureContribution]
    usageHistory: list["UsageMonth"]


class UsageMonth(BaseModel):
    month: str
    mou: float
    revenue: float
    dropBlockRate: float


CustomerDetail.model_rebuild()


# ============================================================
# Listing & pagination
# ============================================================
class CustomerListResponse(BaseModel):
    items: list[Customer]
    total: int
    limit: int
    offset: int


# ============================================================
# KPI
# ============================================================
class KPIVariations(BaseModel):
    activeCustomers: float
    predictedChurners30d: float
    predictedChurnRate: float
    revenueAtRisk: float


class KPIs(BaseModel):
    activeCustomers: int
    predictedChurners30d: int
    predictedChurnRate: float
    revenueAtRisk: int
    variations: KPIVariations


# ============================================================
# Model
# ============================================================
class ConfusionMatrix(BaseModel):
    tp: int
    fp: int
    fn: int
    tn: int


class ModelMetrics(BaseModel):
    rocAuc: float
    f1: float
    precision: float
    recall: float
    accuracy: float
    brier: float
    averagePrecision: float
    optimalThreshold: float
    lastTrainedAt: str
    confusionMatrix: ConfusionMatrix
    nTestSamples: int


class RocPoint(BaseModel):
    fpr: float
    tpr: float


class PRPoint(BaseModel):
    recall: float
    precision: float


class FeatureImportance(BaseModel):
    feature: str
    importance: float


# ============================================================
# Cohorts & overview
# ============================================================
class TrendPoint(BaseModel):
    month: str
    rate: float


class RiskBin(BaseModel):
    range: str
    count: int
    band: RiskBand


class AreaStat(BaseModel):
    area: str
    rate: float
    count: int


class UrgentAlert(BaseModel):
    type: AlertType
    title: str
    desc: str


class Cohort(BaseModel):
    tenureGroup: TenureGroup
    observed: float
    predicted: float
    count: int


class HeatmapCell(BaseModel):
    tenureGroup: TenureGroup
    area: str
    rate: float
    n: int


class HeatmapResponse(BaseModel):
    areas: list[str]
    tenureGroups: list[TenureGroup]
    cells: list[HeatmapCell]


class FunnelStage(BaseModel):
    stage: str
    count: int
    color: str


class Segment(BaseModel):
    segment: str
    count: int
    churnRate: float
    arpu: int
    tenure: int
    score: float


# ============================================================
# Campaigns
# ============================================================
CampaignType = Literal["sms", "email", "call", "multi"]
CampaignStatus = Literal["pending", "sending", "completed", "cancelled"]


class CampaignTypeInfo(BaseModel):
    code: CampaignType
    label: str
    description: str
    costPerCustomer: float
    expectedRetentionLift: float
    defaultMessage: str
    channelIcon: str


class CampaignCreate(BaseModel):
    customerIds: list[str] = Field(..., min_length=1)
    type: CampaignType = "sms"
    message: str | None = None
    notes: str | None = None


class CampaignPreviewRequest(BaseModel):
    customerIds: list[str] = Field(..., min_length=1)
    type: CampaignType


class CampaignPreview(BaseModel):
    type: CampaignType
    nCustomers: int
    totalCost: float
    estimatedRevenueSaved: float
    estimatedNet: float
    estimatedRoi: float


class Campaign(BaseModel):
    campaignId: str
    type: CampaignType
    status: CampaignStatus
    customerIds: list[str]
    message: str
    createdAt: str
    sentAt: str | None = None
    completedAt: str | None = None
    cancelledAt: str | None = None
    costPerCustomer: float
    totalCost: float
    estimatedRevenueSaved: float
    estimatedRoi: float
    notes: str | None = None


class CampaignListResponse(BaseModel):
    items: list[Campaign]
    total: int


class CampaignStatusUpdate(BaseModel):
    status: CampaignStatus


class CampaignTypeStat(BaseModel):
    type: CampaignType
    count: int
    totalCustomers: int
    totalCost: float
    totalSaved: float
    avgRoi: float


class CampaignAnalytics(BaseModel):
    totalCampaigns: int
    totalCustomersTargeted: int
    totalCost: float
    totalEstimatedSaved: float
    totalEstimatedNet: float
    overallRoi: float
    byStatus: dict[str, int]
    byType: list[CampaignTypeStat]
