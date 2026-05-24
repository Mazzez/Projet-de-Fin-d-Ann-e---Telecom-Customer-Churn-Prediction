import { useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Icon } from "@/components/primitives/Icon";
import { RiskBand } from "@/components/primitives/RiskBand";
import { Gauge } from "@/components/charts/Gauge";
import { Sparkline } from "@/components/charts/Sparkline";
import { DataState } from "@/components/primitives/States";
import { CampaignWizard } from "@/components/CampaignWizard";
import { useApi } from "@/hooks/useApi";
import { useState } from "react";
import { useT } from "@/context/LanguageContext";
import { maritalLabel, planLabel } from "@/i18n/apiLabels";
import { getCustomer } from "@/api/endpoints";
import { toast } from "@/App";
import type { TenureGroup, CustomerDetail } from "@/api/types";
import type { TranslationKey } from "@/i18n/translations";

const TENURE_KEYS: Record<TenureGroup, TranslationKey> = {
  "0_12": "atrisk.tenureGroup.0_12",
  "12_24": "atrisk.tenureGroup.12_24",
  "24_36": "atrisk.tenureGroup.24_36",
  "36_plus": "atrisk.tenureGroup.36_plus",
};

interface ActionDef {
  titleKey: TranslationKey;
  cost: string;
  impact: string;
  descKey: TranslationKey;
  applies: (c: CustomerDetail) => boolean;
  withN?: (c: CustomerDetail) => number;
}

const ACTIONS: ActionDef[] = [
  {
    titleKey: "profile.actions.newDevice",
    cost: "−180 €",
    impact: "−42 %",
    descKey: "profile.actions.newDeviceDesc",
    applies: (c) => c.eqpdays > 365,
    withN: (c) => c.eqpdays,
  },
  {
    titleKey: "profile.actions.customPlan",
    cost: "−12 €/mois",
    impact: "−28 %",
    descKey: "profile.actions.customPlanDesc",
    applies: (c) => c.arpu > 25,
  },
  {
    titleKey: "profile.actions.retentionCall",
    cost: "−8 €",
    impact: "−15 %",
    descKey: "profile.actions.retentionCallDesc",
    applies: () => true,
  },
];

export const PageProfile = () => {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const t = useT();
  const customerQ = useApi((s) => getCustomer(id, s), [id]);
  const [wizardOpen, setWizardOpen] = useState(false);

  return (
    <div className="page">
      <div style={{ marginBottom: 16 }}>
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          onClick={() => navigate("/at-risk")}
          style={{ paddingLeft: 0 }}
        >
          <Icon name="chevL" size={12} /> {t("profile.backToList")}
        </button>
      </div>

      <DataState
        data={customerQ.data}
        loading={customerQ.loading}
        error={customerQ.error}
        onRetry={customerQ.refetch}
        height={400}
      >
        {(c) => {
          const lastUsage = c.usageHistory[c.usageHistory.length - 1];
          const recommended = ACTIONS.filter((a) => a.applies(c));
          return (
            <>
              <Card padding={true} className="mb-4">
                <div style={{ display: "flex", gap: 32, alignItems: "center" }}>
                  <Gauge value={c.churnProbability} />
                  <div style={{ flex: 1 }}>
                    <RiskBand score={c.churnProbability} />
                    <div
                      style={{
                        fontSize: 22, fontWeight: 600, marginTop: 8,
                        color: "var(--fg-1)",
                      }}
                    >
                      {t("profile.id", { id: c.customerId })}
                    </div>
                    <div style={{ fontSize: 13, color: "var(--fg-3)", marginTop: 4 }}>
                      {c.area} · {planLabel(c.plan, t)}
                    </div>
                    <div style={{ display: "flex", gap: 36, marginTop: 16, flexWrap: "wrap" }}>
                      <Stat
                        label={t("profile.stat.tenure")}
                        val={t("atrisk.tenure.months", { n: c.tenureMonths })}
                      />
                      <Stat
                        label={t("profile.stat.arpu")}
                        val={`${c.arpu.toFixed(1).replace(".", ",")} €`}
                      />
                      <Stat
                        label={t("profile.stat.equipment")}
                        val={`${c.eqpdays} ${t("profile.stat.daysShort")}`}
                      />
                      <Stat
                        label={t("profile.stat.status")}
                        val={c.churnPrediction ? t("profile.stat.atRisk") : t("profile.stat.stable")}
                      />
                      <Stat
                        label={t("profile.stat.tenureGroup")}
                        val={t(TENURE_KEYS[c.tenureGroup])}
                      />
                      {c.actualChurn !== undefined && (
                        <Stat
                          label={t("profile.stat.actualChurn")}
                          val={c.actualChurn === 1 ? t("common.yes") : t("common.no")}
                        />
                      )}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <Button
                      variant="primary"
                      icon="send"
                      onClick={() => setWizardOpen(true)}
                    >
                      {t("profile.triggerCampaign")}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => toast(t("profile.contactedToast", { id: c.customerId }))}
                    >
                      {t("profile.markContacted")}
                    </Button>
                  </div>
                </div>
              </Card>

              <div className="grid-2 mb-4" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
                <Card
                  title={t("profile.whyRisk")}
                  subtitle={t("profile.whyRiskSub", { n: c.riskFactorContribution.length })}
                >
                  <ContribList contribs={c.riskFactorContribution} />
                </Card>
                <Card title={t("profile.data.title")} subtitle={t("profile.data.subtitle")}>
                  <div
                    style={{
                      display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14,
                    }}
                  >
                    <KVPair label={t("profile.data.marital")} value={maritalLabel(c.maritalStatus, t)} />
                    <KVPair
                      label={t("profile.data.creditCard")}
                      value={c.creditCard ? t("common.yes") : t("common.no")}
                    />
                    <KVPair label={t("profile.data.area")} value={c.area} />
                    <KVPair label={t("profile.data.plan")} value={planLabel(c.plan, t)} />
                    <KVPair
                      label={t("profile.data.usage")}
                      value={t("profile.usageMin", { n: c.monthlyUsage })}
                    />
                    <KVPair
                      label={t("profile.data.prediction")}
                      value={c.churnPrediction === 1 ? t("profile.data.churn") : t("profile.data.stay")}
                    />
                  </div>
                </Card>
              </div>

              <Card title={t("profile.history.title")} subtitle={t("profile.history.subtitle")} className="mb-4">
                <div className="grid-3" style={{ gap: 24 }}>
                  <UsageStat
                    label={t("profile.history.minutes")}
                    value={`${lastUsage.mou}`}
                    unit={t("profile.history.minutesUnit")}
                    series={c.usageHistory.slice(-6)}
                    field="mou"
                    color="var(--essai-blue-700)"
                  />
                  <UsageStat
                    label={t("profile.history.revenue")}
                    value={`${lastUsage.revenue}`}
                    unit="€"
                    series={c.usageHistory.slice(-6)}
                    field="revenue"
                    color="var(--essai-blue-700)"
                  />
                  <UsageStat
                    label={t("profile.history.drop")}
                    value={`${lastUsage.dropBlockRate}`}
                    unit="%"
                    series={c.usageHistory.slice(-6)}
                    field="dropBlockRate"
                    color="var(--risk-high-600)"
                  />
                </div>
              </Card>

              <Card
                title={t("profile.actions.title")}
                subtitle={t("profile.actions.subtitle")}
              >
                <div className="grid-3">
                  {recommended.map((a) => {
                    const title = t(a.titleKey);
                    const desc = a.withN
                      ? t(a.descKey, { n: a.withN(c) })
                      : t(a.descKey);
                    return (
                      <div
                        key={a.titleKey}
                        style={{
                          padding: 16,
                          background: "var(--bg-muted)",
                          borderRadius: 12,
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--fg-1)" }}>
                          {title}
                        </div>
                        <div style={{ fontSize: 13, color: "var(--fg-2)", lineHeight: 1.4 }}>
                          {desc}
                        </div>
                        <div style={{ display: "flex", gap: 12, marginTop: 4, fontSize: 11 }}>
                          <div>
                            <span className="muted">{t("profile.actions.cost")} · </span>
                            <strong style={{ color: "var(--fg-1)" }}>{a.cost}</strong>
                          </div>
                          <div>
                            <span className="muted">{t("profile.actions.impact")} · </span>
                            <strong style={{ color: "var(--risk-low-fg)" }}>{a.impact}</strong>
                          </div>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => toast(t("profile.actionPlanned", { action: title, id: c.customerId }))}
                        >
                          {t("common.choose")}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </>
          );
        }}
      </DataState>

      <CampaignWizard
        open={wizardOpen}
        customerIds={[id]}
        onClose={() => setWizardOpen(false)}
        onSent={(campaign) => {
          toast(t("profile.campaignSent", { id }));
          setTimeout(() => navigate(`/campaigns/${campaign.campaignId}`), 800);
        }}
      />
    </div>
  );
};

// ----------------------------------------------------------------
// Sous-composants
// ----------------------------------------------------------------
const Stat = ({ label, val }: { label: string; val: string }) => (
  <div>
    <div className="stat-label">{label}</div>
    <div className="stat-val">{val}</div>
  </div>
);

const KVPair = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className="stat-label">{label}</div>
    <div className="stat-val" style={{ fontSize: 14 }}>{value}</div>
  </div>
);

interface UsageStatProps {
  label: string;
  value: string;
  unit: string;
  series: CustomerDetail["usageHistory"];
  field: "mou" | "revenue" | "dropBlockRate";
  color: string;
}

const UsageStat = ({ label, value, unit, series, field, color }: UsageStatProps) => (
  <div>
    <div className="stat-label">{label}</div>
    <div
      style={{
        font: "600 24px/1 var(--font-sans)",
        fontVariantNumeric: "tabular-nums",
        margin: "6px 0 14px",
      }}
    >
      {value}
      <span
        style={{
          fontSize: 14, fontWeight: 500, color: "var(--fg-3)", marginLeft: 4,
        }}
      >
        {unit}
      </span>
    </div>
    <Sparkline data={series} valueField={field} color={color} />
  </div>
);

interface ContribListProps {
  contribs: CustomerDetail["riskFactorContribution"];
}

const ContribList = ({ contribs }: ContribListProps) => {
  const t = useT();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {contribs.map((f, i) => {
        const isPush = f.impact > 0;
        const w = Math.min(40, Math.abs(f.impact) * 100);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 160,
                fontFamily: "JetBrains Mono",
                fontSize: 12,
                color: "var(--fg-2)",
                textAlign: "right",
              }}
            >
              {f.feature}
            </div>
            <div
              style={{
                flex: 1,
                height: 14,
                background: "var(--bg-muted)",
                borderRadius: 4,
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: -3,
                  bottom: -3,
                  width: 1,
                  background: "var(--fg-4)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  height: "100%",
                  borderRadius: 4,
                  background: isPush ? "var(--risk-high-600)" : "var(--risk-low-600)",
                  ...(isPush ? { left: "50%" } : { right: "50%" }),
                  width: `${w}%`,
                }}
              />
            </div>
            <div
              style={{
                width: 60,
                textAlign: "right",
                fontFamily: "JetBrains Mono",
                fontSize: 12,
                fontWeight: 600,
                color: isPush ? "var(--risk-high-fg)" : "var(--risk-low-fg)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {isPush ? "+" : "−"}
              {Math.abs(f.impact).toFixed(2).replace(".", ",")}
            </div>
          </div>
        );
      })}
      <div
        style={{
          display: "flex",
          gap: 16,
          marginTop: 8,
          fontSize: 11,
          color: "var(--fg-3)",
        }}
      >
        <span>
          <span
            style={{
              display: "inline-block",
              width: 10,
              height: 10,
              background: "var(--risk-high-600)",
              borderRadius: 2,
              marginRight: 6,
              verticalAlign: "middle",
            }}
          />
          {t("profile.contrib.push")}
        </span>
        <span>
          <span
            style={{
              display: "inline-block",
              width: 10,
              height: 10,
              background: "var(--risk-low-600)",
              borderRadius: 2,
              marginRight: 6,
              verticalAlign: "middle",
            }}
          />
          {t("profile.contrib.protect")}
        </span>
      </div>
    </div>
  );
};
