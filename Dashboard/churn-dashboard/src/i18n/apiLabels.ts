// =====================================================================
// Mapping valeurs API (hardcodées en français côté backend) → clés i18n
// Permet de traduire dans l'UI sans modifier les données backend.
// =====================================================================

import type { CampaignType } from "@/api/types";
import type { TranslationKey } from "./translations";

// ------------------------------------------------- Campaign types
export const campaignTypeLabelKey = (code: CampaignType): TranslationKey =>
  `campaign.type.${code}.label` as TranslationKey;

export const campaignTypeDescKey = (code: CampaignType): TranslationKey =>
  `campaign.type.${code}.desc` as TranslationKey;

export const campaignTypeMessageKey = (code: CampaignType): TranslationKey =>
  `campaign.type.${code}.message` as TranslationKey;

// ------------------------------------------------- Top risk factors
// Le backend renvoie les libellés français : "Équipement vieux", etc.
const FACTOR_MAP: Record<string, TranslationKey> = {
  "Équipement vieux": "factor.equipment",
  "Usage en baisse": "factor.usageDrop",
  "Échec d'appel élevé": "factor.callFailure",
  "Dépassement forfait": "factor.overuse",
  "Ancienneté faible": "factor.lowTenure",
  "Lignes inactives": "factor.inactiveLines",
  "—": "factor.none",
};

export const factorLabel = (
  raw: string,
  t: (key: TranslationKey) => string,
): string => {
  const key = FACTOR_MAP[raw];
  return key ? t(key) : raw;
};

// ------------------------------------------------- Marital status
const MARITAL_MAP: Record<string, TranslationKey> = {
  "Célibataire": "marital.single",
  "Marié(e)": "marital.married",
  "Divorcé(e)": "marital.divorced",
  "Veuf/Veuve": "marital.widowed",
};

export const maritalLabel = (
  raw: string,
  t: (key: TranslationKey) => string,
): string => {
  const key = MARITAL_MAP[raw];
  return key ? t(key) : raw;
};

// ------------------------------------------------- Plan names
const PLAN_MAP: Record<string, TranslationKey> = {
  "Forfait Premium": "plan.premium",
  "Forfait Essentiel": "plan.essentiel",
  "Forfait Famille": "plan.famille",
  "Forfait Pro": "plan.pro",
};

export const planLabel = (
  raw: string,
  t: (key: TranslationKey) => string,
): string => {
  const key = PLAN_MAP[raw];
  return key ? t(key) : raw;
};
