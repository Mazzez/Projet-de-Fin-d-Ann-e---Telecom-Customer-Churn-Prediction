// =====================================================================
// Endpoints typés — contrat API avec le backend FastAPI
// =====================================================================

import { apiFetch } from "./client";
import type {
  Campaign, CampaignAnalytics, CampaignListResponse, CampaignPreview,
  CampaignType, CampaignTypeInfo, Cohort, Customer, CustomerDetail,
  CustomerListParams, CustomerListResponse, FeatureImportance, FunnelStage,
  Health, HeatmapResponse, KPIs, ModelMetrics, PRPoint, RiskBin, RocPoint,
  Segment, TrendPoint, AreaStat, UrgentAlert,
} from "./types";

// ------------------------------------------------------------------ Health
export const getHealth = (signal?: AbortSignal) =>
  apiFetch<Health>("/health", { signal });

// ------------------------------------------------------------------ Overview
export const getKpis = (signal?: AbortSignal) =>
  apiFetch<KPIs>("/kpis", { signal });
export const getRiskDistribution = (signal?: AbortSignal) =>
  apiFetch<RiskBin[]>("/risk-distribution", { signal });
export const getTrend = (signal?: AbortSignal) =>
  apiFetch<TrendPoint[]>("/trend", { signal });
export const getTopAreas = (signal?: AbortSignal) =>
  apiFetch<AreaStat[]>("/top-areas", { signal });
export const getUrgentAlerts = (signal?: AbortSignal) =>
  apiFetch<UrgentAlert[]>("/urgent-alerts", { signal });

// ------------------------------------------------------------------ Customers
export const listCustomers = (
  params: CustomerListParams,
  signal?: AbortSignal,
) =>
  apiFetch<CustomerListResponse>("/customers", {
    query: params as Record<string, string | number | boolean | undefined | null>,
    signal,
  });

export const getCustomer = (id: string, signal?: AbortSignal) =>
  apiFetch<CustomerDetail>(`/customers/${encodeURIComponent(id)}`, { signal });

export const getAreas = (signal?: AbortSignal) =>
  apiFetch<string[]>("/areas", { signal });

// ------------------------------------------------------------------ Model
export const getModelMetrics = (signal?: AbortSignal) =>
  apiFetch<ModelMetrics>("/model/metrics", { signal });
export const getRocCurve = (signal?: AbortSignal) =>
  apiFetch<RocPoint[]>("/model/roc-curve", { signal });
export const getPrCurve = (signal?: AbortSignal) =>
  apiFetch<PRPoint[]>("/model/pr-curve", { signal });
export const getFeatureImportance = (signal?: AbortSignal) =>
  apiFetch<FeatureImportance[]>("/model/feature-importance", { signal });

// ------------------------------------------------------------------ Cohorts
export const getCohorts = (signal?: AbortSignal) =>
  apiFetch<Cohort[]>("/cohorts", { signal });
export const getHeatmap = (signal?: AbortSignal) =>
  apiFetch<HeatmapResponse>("/cohorts/heatmap", { signal });
export const getFunnel = (signal?: AbortSignal) =>
  apiFetch<FunnelStage[]>("/cohorts/funnel", { signal });
export const getSegments = (signal?: AbortSignal) =>
  apiFetch<Segment[]>("/cohorts/segments", { signal });

// ------------------------------------------------------------------ Campaigns
export const getCampaignTypes = (signal?: AbortSignal) =>
  apiFetch<CampaignTypeInfo[]>("/campaigns/types", { signal });

export const previewCampaign = (
  body: { customerIds: string[]; type: CampaignType },
  signal?: AbortSignal,
) =>
  apiFetch<CampaignPreview>("/campaigns/preview", { method: "POST", body, signal });

export const createCampaign = (
  body: {
    customerIds: string[];
    type: CampaignType;
    message?: string;
    notes?: string;
  },
  signal?: AbortSignal,
) =>
  apiFetch<Campaign>("/campaigns", { method: "POST", body, signal });

export const listCampaigns = (
  query?: { status?: string; type?: string; limit?: number; offset?: number },
  signal?: AbortSignal,
) =>
  apiFetch<CampaignListResponse>("/campaigns", { query, signal });

export const getCampaign = (id: string, signal?: AbortSignal) =>
  apiFetch<Campaign>(`/campaigns/${encodeURIComponent(id)}`, { signal });

export const cancelCampaign = (id: string, signal?: AbortSignal) =>
  apiFetch<Campaign>(`/campaigns/${encodeURIComponent(id)}/cancel`, {
    method: "POST", signal,
  });

export const updateCampaignStatus = (
  id: string,
  status: "sending" | "completed" | "cancelled",
  signal?: AbortSignal,
) =>
  apiFetch<Campaign>(`/campaigns/${encodeURIComponent(id)}/status`, {
    method: "PATCH", body: { status }, signal,
  });

export const getCampaignAnalytics = (signal?: AbortSignal) =>
  apiFetch<CampaignAnalytics>("/campaigns/analytics", { signal });

// Re-export pour ergonomie
export type { Customer };
