// =====================================================================
// Format helpers (French locale)
// =====================================================================

export const fmtNum = (n: number): string =>
  new Intl.NumberFormat("fr-FR").format(n);

export const fmtCurrency = (n: number): string =>
  `${fmtNum(Math.round(n))} €`;

export const fmtPct = (n: number, d = 1): string =>
  `${n.toFixed(d).replace(".", ",")} %`;

export const fmtScore = (n: number): string =>
  n.toFixed(2).replace(".", ",");

export const fmtDelta = (v: number): string =>
  `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1).replace(".", ",")} %`;

export type RiskTone = "high" | "med" | "low";

export const scoreTone = (s: number): RiskTone =>
  s >= 0.7 ? "high" : s >= 0.4 ? "med" : "low";
