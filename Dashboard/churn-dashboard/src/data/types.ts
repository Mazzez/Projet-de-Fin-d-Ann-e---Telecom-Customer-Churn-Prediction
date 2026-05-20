// =====================================================================
// Types — ESSAI Churn Dashboard
// =====================================================================

export type TenureGroup = "0_12" | "12_24" | "24_36" | "36_plus";

export type RiskBand = "low" | "low-med" | "med" | "high" | "very-high";

export type AlertType = "high" | "med" | "info";

export interface UsageMonth {
  month: string;
  mou: number;
  revenue: number;
  dropBlockRate: number;
}

export interface FeatureContribution {
  feature: string;
  impact: number;
}

export interface Customer {
  customerId: string;
  churnProbability: number;
  churnPrediction: 0 | 1;
  tenureMonths: number;
  arpu: number;
  area: string;
  tenureGroup: TenureGroup;
  maritalStatus: string;
  creditCard: boolean;
  eqpdays: number;
  monthlyUsage: number;
  topRiskFactor: string;
  riskFactorContribution: FeatureContribution[];
  usageHistory: UsageMonth[];
  plan: string;
}

export interface KPIs {
  activeCustomers: number;
  predictedChurners30d: number;
  predictedChurnRate: number;
  revenueAtRisk: number;
  variations: {
    activeCustomers: number;
    predictedChurners30d: number;
    predictedChurnRate: number;
    revenueAtRisk: number;
  };
}

export interface ChurnTrendPoint {
  month: string;
  rate: number;
}

export interface RiskBin {
  range: string;
  count: number;
  band: RiskBand;
}

export interface AreaStat {
  area: string;
  rate: number;
  count: number;
}

export interface UrgentAlert {
  type: AlertType;
  title: string;
  desc: string;
}

export interface Cohort {
  tenureGroup: TenureGroup;
  observed: number;
  predicted: number;
  count: number;
}

export interface HeatmapCell {
  tenureGroup: TenureGroup;
  area: string;
  rate: number;
}

export interface FunnelStage {
  stage: string;
  count: number;
  color: string;
}

export interface Segment {
  segment: string;
  count: number;
  churnRate: number;
  arpu: number;
  tenure: number;
  score: number;
}

export interface FeatureImportance {
  feature: string;
  importance: number;
}

export interface ConfusionMatrix {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
}

export interface ModelMetrics {
  rocAuc: number;
  f1: number;
  precision: number;
  recall: number;
  brier: number;
  accuracy: number;
  optimalThreshold: number;
  lastTrainedAt: string;
  confusionMatrix: ConfusionMatrix;
}

export interface CurvePoint {
  fpr?: number;
  tpr?: number;
  recall?: number;
  precision?: number;
}

export interface MockData {
  CUSTOMERS: Customer[];
  KPIS: KPIs;
  CHURN_TREND: ChurnTrendPoint[];
  RISK_DISTRIBUTION: RiskBin[];
  TOP_AREAS: AreaStat[];
  URGENT_ALERTS: UrgentAlert[];
  COHORTS: Cohort[];
  HEATMAP: HeatmapCell[];
  HEATMAP_AREAS: string[];
  TENURE_GROUPS: TenureGroup[];
  FUNNEL: FunnelStage[];
  SEGMENTS: Segment[];
  FEATURE_IMPORTANCE: FeatureImportance[];
  MODEL_METRICS: ModelMetrics;
  ROC_CURVE: { fpr: number; tpr: number }[];
  PR_CURVE: { recall: number; precision: number }[];
  AREAS: string[];
  MONTHS_FR: string[];
}
