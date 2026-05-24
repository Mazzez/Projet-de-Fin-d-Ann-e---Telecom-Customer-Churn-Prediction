// =====================================================================
// Types API — miroir des schemas Pydantic du backend
// =====================================================================

export type TenureGroup = "0_12" | "12_24" | "24_36" | "36_plus";
export type RiskBand = "low" | "low-med" | "med" | "high" | "very-high";
export type AlertType = "high" | "med" | "info";

export interface Customer {
  customerId: string;
  churnProbability: number;
  churnPrediction: number;
  actualChurn?: number;
  tenureMonths: number;
  tenureGroup: TenureGroup;
  arpu: number;
  area: string;
  plan: string;
  maritalStatus: string;
  creditCard: boolean;
  eqpdays: number;
  monthlyUsage: number;
  topRiskFactor: string;
}

export interface FeatureContribution {
  feature: string;
  impact: number;
}

export interface UsageMonth {
  month: string;
  mou: number;
  revenue: number;
  dropBlockRate: number;
}

export interface CustomerDetail extends Customer {
  riskFactorContribution: FeatureContribution[];
  usageHistory: UsageMonth[];
}

export interface CustomerListResponse {
  items: Customer[];
  total: number;
  limit: number;
  offset: number;
}

export interface CustomerListParams {
  scoreMin?: number;
  scoreMax?: number;
  tenureGroup?: string;
  area?: string;
  credit?: "with" | "without";
  search?: string;
  sortBy?: "churnProbability" | "tenureMonths" | "arpu" | "eqpdays";
  sortDir?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export interface KPIVariations {
  activeCustomers: number;
  predictedChurners30d: number;
  predictedChurnRate: number;
  revenueAtRisk: number;
}

export interface KPIs {
  activeCustomers: number;
  predictedChurners30d: number;
  predictedChurnRate: number;
  revenueAtRisk: number;
  variations: KPIVariations;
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
  accuracy: number;
  brier: number;
  averagePrecision: number;
  optimalThreshold: number;
  lastTrainedAt: string;
  confusionMatrix: ConfusionMatrix;
  nTestSamples: number;
}

export interface RocPoint { fpr: number; tpr: number; }
export interface PRPoint { recall: number; precision: number; }
export interface FeatureImportance { feature: string; importance: number; }
export interface TrendPoint { month: string; rate: number; }
export interface RiskBin { range: string; count: number; band: RiskBand; }
export interface AreaStat { area: string; rate: number; count: number; }
export interface UrgentAlert { type: AlertType; title: string; desc: string; }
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
  n: number;
}
export interface HeatmapResponse {
  areas: string[];
  tenureGroups: TenureGroup[];
  cells: HeatmapCell[];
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
export type CampaignType = "sms" | "email" | "call" | "multi";
export type CampaignStatus = "pending" | "sending" | "completed" | "cancelled";

export interface CampaignTypeInfo {
  code: CampaignType;
  label: string;
  description: string;
  costPerCustomer: number;
  expectedRetentionLift: number;
  defaultMessage: string;
  channelIcon: string;
}

export interface CampaignPreview {
  type: CampaignType;
  nCustomers: number;
  totalCost: number;
  estimatedRevenueSaved: number;
  estimatedNet: number;
  estimatedRoi: number;
}

export interface Campaign {
  campaignId: string;
  type: CampaignType;
  status: CampaignStatus;
  customerIds: string[];
  message: string;
  createdAt: string;
  sentAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  costPerCustomer: number;
  totalCost: number;
  estimatedRevenueSaved: number;
  estimatedRoi: number;
  notes: string | null;
}

export interface CampaignListResponse {
  items: Campaign[];
  total: number;
}

export interface CampaignTypeStat {
  type: CampaignType;
  count: number;
  totalCustomers: number;
  totalCost: number;
  totalSaved: number;
  avgRoi: number;
}

export interface CampaignAnalytics {
  totalCampaigns: number;
  totalCustomersTargeted: number;
  totalCost: number;
  totalEstimatedSaved: number;
  totalEstimatedNet: number;
  overallRoi: number;
  byStatus: Record<string, number>;
  byType: CampaignTypeStat[];
}
export interface Health {
  status: string;
  cacheLoadedAt: string;
  modelMetrics: ModelMetrics;
}
