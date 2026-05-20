// =====================================================================
// Mock data — ESSAI Churn Dashboard
// 60 customers, 12 months of history, coherent KPIs.
// =====================================================================

import type {
  Customer,
  TenureGroup,
  FeatureContribution,
  UsageMonth,
  MockData,
} from "./types";

const AREAS = [
  "Île-de-France", "Auvergne-Rhône-Alpes", "Hauts-de-France",
  "Provence-Alpes-Côte d'Azur", "Occitanie", "Nouvelle-Aquitaine",
  "Grand Est", "Bretagne", "Normandie", "Pays de la Loire",
  "Centre-Val de Loire", "Bourgogne-Franche-Comté", "Corse",
  "Guadeloupe", "Martinique", "Guyane", "La Réunion",
  "Mayotte", "Saint-Pierre-et-Miquelon",
];

const REASONS = [
  "Équipement vieux", "Usage en baisse", "Échec d'appel élevé",
  "Dépassement forfait", "Ancienneté faible", "Pas de carte crédit",
  "Baisse minutes", "Qualité service",
];

const TENURE_GROUPS: TenureGroup[] = ["0_12", "12_24", "24_36", "36_plus"];
const MARITAL = ["Célibataire", "Marié(e)", "Divorcé(e)", "Veuf/Veuve"];

// Deterministic pseudo-random
let __seed = 42;
const rand = () => {
  __seed = (__seed * 9301 + 49297) % 233280;
  return __seed / 233280;
};
const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const range = (min: number, max: number, dec = 0): number => {
  const v = min + rand() * (max - min);
  return dec === 0 ? Math.round(v) : parseFloat(v.toFixed(dec));
};

const MONTHS_FR = [
  "juin 24", "juil. 24", "août 24", "sept. 24", "oct. 24", "nov. 24",
  "déc. 24", "janv. 25", "févr. 25", "mars 25", "avr. 25", "mai 25",
];

const buildHistory = (
  baseUsage: number,
  baseRev: number,
  baseDrop: number,
  churnish: boolean,
): UsageMonth[] =>
  MONTHS_FR.map((m, i) => {
    const decay = churnish ? 1 - i * 0.04 : 1 + (rand() - 0.5) * 0.05;
    return {
      month: m,
      mou: Math.max(0, Math.round(baseUsage * decay + (rand() - 0.5) * 30)),
      revenue: Math.max(
        0,
        parseFloat((baseRev * decay + (rand() - 0.5) * 4).toFixed(1)),
      ),
      dropBlockRate: Math.max(
        0,
        parseFloat(
          (baseDrop + (churnish ? i * 0.18 : (rand() - 0.5) * 0.4)).toFixed(2),
        ),
      ),
    };
  });

const buildContribs = (prob: number): FeatureContribution[] => {
  const churnish = prob >= 0.5;
  const allFeatures = [
    { f: "eqpdays",         weight: churnish ? +0.21 : -0.08 },
    { f: "change_mou",      weight: churnish ? +0.15 : -0.04 },
    { f: "drop_block_rate", weight: churnish ? +0.12 : -0.02 },
    { f: "mou_Mean",        weight: churnish ? +0.09 : -0.07 },
    { f: "months",          weight: churnish ? -0.09 : +0.11 },
    { f: "creditcd",        weight: churnish ? -0.05 : +0.04 },
    { f: "totcalls",        weight: churnish ? +0.06 : -0.03 },
  ];
  return allFeatures
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
    .slice(0, 5)
    .map(({ f, weight }) => ({
      feature: f,
      impact: parseFloat(weight.toFixed(2)),
    }));
};

const CUSTOMERS: Customer[] = Array.from({ length: 60 }, (_, i) => {
  const churnProbability = parseFloat(rand().toFixed(2));
  const tenureMonths = range(2, 72);
  const tenureGroup: TenureGroup =
    tenureMonths < 12 ? "0_12" :
    tenureMonths < 24 ? "12_24" :
    tenureMonths < 36 ? "24_36" : "36_plus";
  const arpu = range(18, 95, 1);
  const churnish = churnProbability >= 0.5;
  return {
    customerId: `CUS-${String(100000 + i * 1273 + Math.floor(rand() * 50)).padStart(8, "0")}`,
    churnProbability,
    churnPrediction: (churnProbability >= 0.36 ? 1 : 0) as 0 | 1,
    tenureMonths,
    arpu,
    area: pick(AREAS),
    tenureGroup,
    maritalStatus: pick(MARITAL),
    creditCard: rand() > 0.3,
    eqpdays: range(60, 900),
    monthlyUsage: range(150, 850),
    topRiskFactor: churnish ? pick(REASONS.slice(0, 5)) : "—",
    riskFactorContribution: buildContribs(churnProbability),
    usageHistory: buildHistory(range(200, 700), arpu, range(0.5, 2.5, 1), churnish),
    plan: pick(["Forfait Premium", "Forfait Essentiel", "Forfait Famille", "Forfait Pro"]),
  };
});

CUSTOMERS.sort((a, b) => b.churnProbability - a.churnProbability);

const KPIS = {
  activeCustomers: 89133,
  predictedChurners30d: 8472,
  predictedChurnRate: 49.56,
  revenueAtRisk: 412800,
  variations: {
    activeCustomers: 2.4,
    predictedChurners30d: -1.1,
    predictedChurnRate: 0.8,
    revenueAtRisk: 3.2,
  },
};

const CHURN_TREND = [
  { month: "juin 24", rate: 47.8 }, { month: "juil. 24", rate: 48.1 },
  { month: "août 24", rate: 48.4 }, { month: "sept. 24", rate: 48.0 },
  { month: "oct. 24", rate: 47.6 }, { month: "nov. 24", rate: 47.9 },
  { month: "déc. 24", rate: 48.2 }, { month: "janv. 25", rate: 48.7 },
  { month: "févr. 25", rate: 48.9 }, { month: "mars 25", rate: 49.1 },
  { month: "avr. 25", rate: 49.3 }, { month: "mai 25", rate: 49.56 },
];

const RISK_DISTRIBUTION: MockData["RISK_DISTRIBUTION"] = [
  { range: "0 – 0,2",   count: 28410, band: "low" },
  { range: "0,2 – 0,4", count: 21088, band: "low-med" },
  { range: "0,4 – 0,6", count: 19647, band: "med" },
  { range: "0,6 – 0,8", count: 14220, band: "high" },
  { range: "0,8 – 1,0", count: 5768,  band: "very-high" },
];

const TOP_AREAS = [
  { area: "Île-de-France",                rate: 56.2, count: 14200 },
  { area: "Provence-Alpes-Côte d'Azur",   rate: 53.8, count: 8900 },
  { area: "Hauts-de-France",              rate: 52.4, count: 7600 },
  { area: "Auvergne-Rhône-Alpes",         rate: 51.1, count: 11400 },
  { area: "Grand Est",                    rate: 49.7, count: 6300 },
];

const URGENT_ALERTS: MockData["URGENT_ALERTS"] = [
  { type: "high", title: "10 clients VIP à très haut risque",  desc: "Score > 0,80 et ARPU > 80 €. Action recommandée sous 48 h." },
  { type: "med",  title: "Anomalie cohorte « 24–36 mois »",     desc: "Le taux prédit a augmenté de 4,2 points cette semaine." },
  { type: "info", title: "Modèle réentraîné le 9 mai",          desc: "Stacking 5 bases (+ CatBoost) · ROC-AUC 0,7029 · seuil 0,329." },
];

const COHORTS: MockData["COHORTS"] = [
  { tenureGroup: "0_12",    observed: 0.62, predicted: 0.65, count: 18200 },
  { tenureGroup: "12_24",   observed: 0.54, predicted: 0.56, count: 22100 },
  { tenureGroup: "24_36",   observed: 0.48, predicted: 0.49, count: 21300 },
  { tenureGroup: "36_plus", observed: 0.32, predicted: 0.34, count: 27533 },
];

const HEATMAP_AREAS = TOP_AREAS.map((a) => a.area).concat([
  "Occitanie", "Bretagne", "Normandie", "Nouvelle-Aquitaine",
]);

const HEATMAP: MockData["HEATMAP"] = TENURE_GROUPS.flatMap((tg) =>
  HEATMAP_AREAS.map((area) => ({
    tenureGroup: tg,
    area,
    rate: parseFloat((0.30 + rand() * 0.35).toFixed(2)),
  })),
);
__seed = 42;

const FUNNEL: MockData["FUNNEL"] = [
  { stage: "Clients à risque (score ≥ 0,329)", count: 9620, color: "var(--essai-blue-700)" },
  { stage: "Ciblés par campagne",               count: 4810, color: "var(--essai-blue-600)" },
  { stage: "Contactés",                         count: 3540, color: "var(--essai-blue-500)" },
  { stage: "Retenus",                           count: 1680, color: "var(--risk-low-600)" },
];

const SEGMENTS: MockData["SEGMENTS"] = [
  { segment: "High value", count: 12400, churnRate: 38.2, arpu: 78, tenure: 42, score: 0.34 },
  { segment: "Mid value",  count: 38900, churnRate: 49.8, arpu: 46, tenure: 26, score: 0.48 },
  { segment: "Low value",  count: 37833, churnRate: 56.4, arpu: 22, tenure: 18, score: 0.58 },
];

const FEATURE_IMPORTANCE: MockData["FEATURE_IMPORTANCE"] = [
  { feature: "eqpdays",              importance: 0.148 },
  { feature: "months",               importance: 0.121 },
  { feature: "mou_Mean",             importance: 0.097 },
  { feature: "change_mou",           importance: 0.084 },
  { feature: "hnd_price",            importance: 0.072 },
  { feature: "totmrc_Mean",          importance: 0.066 },
  { feature: "avgqty",               importance: 0.058 },
  { feature: "lor",                  importance: 0.052 },
  { feature: "drop_vce_Mean",        importance: 0.047 },
  { feature: "overage_usage_ratio",  importance: 0.043 },
  { feature: "avgmou",               importance: 0.039 },
  { feature: "asl_flag_Y",           importance: 0.035 },
  { feature: "avgrev",               importance: 0.031 },
  { feature: "rev_Mean",             importance: 0.027 },
  { feature: "inactive_sub_ratio",   importance: 0.023 },
];

const MODEL_METRICS: MockData["MODEL_METRICS"] = {
  rocAuc: 0.7029,
  f1: 0.6958,
  precision: 0.5629,
  recall: 0.9107,
  brier: 0.2185,
  accuracy: 0.6603,
  optimalThreshold: 0.329,
  lastTrainedAt: "9 mai 2026",
  confusionMatrix: { tp: 8141, fp: 6323, fn: 798, tn: 2565 },
};

// ROC curve passing through (0.711, 0.911) — operating point at threshold 0.329
// AUC approx 0.70 with smooth concave shape
const ROC_CURVE = Array.from({ length: 21 }, (_, i) => {
  const fpr = i / 20;
  // Piecewise interpolation: steep early rise, flatter after the operating point
  let tpr: number;
  if (fpr <= 0.711) {
    // Concave segment from (0,0) to (0.711, 0.911)
    tpr = 0.911 * Math.pow(fpr / 0.711, 0.42);
  } else {
    // Linear-ish segment from (0.711, 0.911) to (1, 1)
    tpr = 0.911 + (1 - 0.911) * ((fpr - 0.711) / (1 - 0.711));
  }
  return {
    fpr: parseFloat(fpr.toFixed(3)),
    tpr: parseFloat(Math.min(1, tpr).toFixed(3)),
  };
});

// PR curve passing through (0.911, 0.563) — operating point at threshold 0.329
const PR_CURVE = Array.from({ length: 21 }, (_, i) => {
  const recall = i / 20;
  // Smooth decrease from ~0.78 at recall=0 down to ~0.50 at recall=1, passing through (0.911, 0.563)
  const precision = 0.78 - 0.28 * Math.pow(recall, 1.4);
  return {
    recall: parseFloat(recall.toFixed(3)),
    precision: parseFloat(precision.toFixed(3)),
  };
});

export const MOCK: MockData = {
  CUSTOMERS, KPIS, CHURN_TREND, RISK_DISTRIBUTION, TOP_AREAS, URGENT_ALERTS,
  COHORTS, HEATMAP, HEATMAP_AREAS, TENURE_GROUPS, FUNNEL, SEGMENTS,
  FEATURE_IMPORTANCE, MODEL_METRICS, ROC_CURVE, PR_CURVE, AREAS, MONTHS_FR,
};
