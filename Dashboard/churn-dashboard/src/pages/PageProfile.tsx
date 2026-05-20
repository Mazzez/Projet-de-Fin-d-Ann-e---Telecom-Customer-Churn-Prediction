import { MOCK } from "@/data/mock";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Icon } from "@/components/primitives/Icon";
import { RiskBand } from "@/components/primitives/RiskBand";
import { Gauge } from "@/components/charts/Gauge";
import { Sparkline } from "@/components/charts/Sparkline";
import type { TenureGroup } from "@/data/types";

interface PageProfileProps {
  customerId: string | null;
  goToAtRisk: () => void;
}

const TENURE_LABEL: Record<TenureGroup, string> = {
  "0_12": "0–12 mois",
  "12_24": "12–24 mois",
  "24_36": "24–36 mois",
  "36_plus": "36 mois+",
};

const RECOMMENDED_ACTIONS = [
  {
    title: "Offrir un nouveau terminal",
    cost: "−180 €",
    impact: "−42 %",
    desc: "L'équipement de 412 j est le facteur dominant. Renouvellement subventionné.",
  },
  {
    title: "Forfait personnalisé",
    cost: "−12 €/mois",
    impact: "−28 %",
    desc: "Réduire le tarif au prorata de la baisse d'usage observée.",
  },
  {
    title: "Appel de rétention",
    cost: "−8 €",
    impact: "−15 %",
    desc: "Conseiller dédié, créneau sous 48 h, script « risque élevé ».",
  },
];

export const PageProfile = ({ customerId, goToAtRisk }: PageProfileProps) => {
  const c =
    MOCK.CUSTOMERS.find((x) => x.customerId === customerId) || MOCK.CUSTOMERS[0];
  const lastUsage = c.usageHistory[c.usageHistory.length - 1];

  return (
    <div className="page">
      <div style={{ marginBottom: 16 }}>
        <button
          className="btn btn-ghost btn-sm"
          onClick={goToAtRisk}
          style={{ paddingLeft: 0 }}
        >
          <Icon name="chevL" size={12} /> Retour à la liste
        </button>
      </div>

      <Card padding={true} className="mb-4">
        <div style={{ display: "flex", gap: 32, alignItems: "center" }}>
          <Gauge value={c.churnProbability} />
          <div style={{ flex: 1 }}>
            <RiskBand score={c.churnProbability} />
            <div
              style={{
                fontSize: 22,
                fontWeight: 600,
                marginTop: 8,
                color: "var(--fg-1)",
              }}
            >
              Client {c.customerId}
            </div>
            <div style={{ fontSize: 13, color: "var(--fg-3)", marginTop: 4 }}>
              {c.area} · {c.plan}
            </div>
            <div style={{ display: "flex", gap: 36, marginTop: 16 }}>
              <div>
                <div className="stat-label">Ancienneté</div>
                <div className="stat-val">{c.tenureMonths} mois</div>
              </div>
              <div>
                <div className="stat-label">ARPU</div>
                <div className="stat-val">{c.arpu} €</div>
              </div>
              <div>
                <div className="stat-label">Équipement</div>
                <div className="stat-val">{c.eqpdays} j</div>
              </div>
              <div>
                <div className="stat-label">Statut</div>
                <div className="stat-val">Actif</div>
              </div>
              <div>
                <div className="stat-label">Tranche</div>
                <div className="stat-val">{TENURE_LABEL[c.tenureGroup]}</div>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Button variant="primary" icon="send">
              Déclencher campagne
            </Button>
            <Button variant="secondary">Marquer comme contacté</Button>
          </div>
        </div>
      </Card>

      <div className="grid-2 mb-4" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
        <Card
          title="Pourquoi ce client est à risque"
          subtitle="Top 5 facteurs locaux · contribution SHAP au seuil 0,36"
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {c.riskFactorContribution.map((f, i) => {
              const isPush = f.impact > 0;
              const w = Math.min(40, Math.abs(f.impact) * 100);
              return (
                <div
                  key={i}
                  style={{ display: "flex", alignItems: "center", gap: 12 }}
                >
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
                        background: isPush
                          ? "var(--risk-high-600)"
                          : "var(--risk-low-600)",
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
                      color: isPush
                        ? "var(--risk-high-fg)"
                        : "var(--risk-low-fg)",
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
                Pousse vers le churn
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
                Protège du churn
              </span>
            </div>
          </div>
        </Card>
        <Card title="Données client" subtitle="Profil et abonnement">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 14,
            }}
          >
            <div>
              <div className="stat-label">Statut marital</div>
              <div className="stat-val" style={{ fontSize: 14 }}>
                {c.maritalStatus}
              </div>
            </div>
            <div>
              <div className="stat-label">Carte de crédit</div>
              <div className="stat-val" style={{ fontSize: 14 }}>
                {c.creditCard ? "Oui" : "Non"}
              </div>
            </div>
            <div>
              <div className="stat-label">Zone</div>
              <div className="stat-val" style={{ fontSize: 14 }}>
                {c.area}
              </div>
            </div>
            <div>
              <div className="stat-label">Forfait</div>
              <div className="stat-val" style={{ fontSize: 14 }}>
                {c.plan}
              </div>
            </div>
            <div>
              <div className="stat-label">Usage moyen</div>
              <div className="stat-val" style={{ fontSize: 14 }}>
                {c.monthlyUsage} min
              </div>
            </div>
            <div>
              <div className="stat-label">Prédiction</div>
              <div className="stat-val" style={{ fontSize: 14 }}>
                {c.churnPrediction === 1 ? "Churn" : "Reste"}
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Historique d'usage" subtitle="6 derniers mois" className="mb-4">
        <div className="grid-3" style={{ gap: 24 }}>
          <div>
            <div className="stat-label">Minutes (mou)</div>
            <div
              style={{
                font: "600 24px/1 var(--font-sans)",
                fontVariantNumeric: "tabular-nums",
                margin: "6px 0 14px",
              }}
            >
              {lastUsage.mou}
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 500,
                  color: "var(--fg-3)",
                  marginLeft: 4,
                }}
              >
                min/mois
              </span>
            </div>
            <Sparkline
              data={c.usageHistory.slice(-6)}
              valueField="mou"
              color="var(--essai-blue-700)"
            />
          </div>
          <div>
            <div className="stat-label">Revenu mensuel</div>
            <div
              style={{
                font: "600 24px/1 var(--font-sans)",
                fontVariantNumeric: "tabular-nums",
                margin: "6px 0 14px",
              }}
            >
              {lastUsage.revenue}
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 500,
                  color: "var(--fg-3)",
                  marginLeft: 4,
                }}
              >
                €
              </span>
            </div>
            <Sparkline
              data={c.usageHistory.slice(-6)}
              valueField="revenue"
              color="var(--essai-blue-700)"
            />
          </div>
          <div>
            <div className="stat-label">Drop / block rate</div>
            <div
              style={{
                font: "600 24px/1 var(--font-sans)",
                fontVariantNumeric: "tabular-nums",
                margin: "6px 0 14px",
              }}
            >
              {lastUsage.dropBlockRate}
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 500,
                  color: "var(--fg-3)",
                  marginLeft: 4,
                }}
              >
                %
              </span>
            </div>
            <Sparkline
              data={c.usageHistory.slice(-6)}
              valueField="dropBlockRate"
              color="var(--risk-high-600)"
            />
          </div>
        </div>
      </Card>

      <Card
        title="Actions recommandées"
        subtitle="Suggestions priorisées par impact attendu"
      >
        <div className="grid-3">
          {RECOMMENDED_ACTIONS.map((a, i) => (
            <div
              key={i}
              style={{
                padding: 16,
                background: "var(--bg-muted)",
                borderRadius: 12,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{ fontSize: 14, fontWeight: 600, color: "var(--fg-1)" }}
              >
                {a.title}
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: "var(--fg-2)",
                  lineHeight: 1.4,
                }}
              >
                {a.desc}
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  marginTop: 4,
                  fontSize: 11,
                }}
              >
                <div>
                  <span className="muted">Coût · </span>
                  <strong style={{ color: "var(--fg-1)" }}>{a.cost}</strong>
                </div>
                <div>
                  <span className="muted">Impact · </span>
                  <strong style={{ color: "var(--risk-low-fg)" }}>
                    {a.impact}
                  </strong>
                </div>
              </div>
              <Button variant="secondary" size="sm">
                Choisir
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
