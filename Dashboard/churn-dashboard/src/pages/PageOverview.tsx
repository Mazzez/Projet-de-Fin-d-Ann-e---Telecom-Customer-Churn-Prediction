import { MOCK } from "@/data/mock";
import { fmtNum } from "@/utils/format";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";
import { KPICard } from "@/components/primitives/KPICard";
import { Icon } from "@/components/primitives/Icon";
import { LineChart } from "@/components/charts/LineChart";
import { BarChartH } from "@/components/charts/BarChartH";
import { Histogram } from "@/components/charts/Histogram";

interface PageOverviewProps {
  goToAtRisk: () => void;
}

export const PageOverview = ({ goToAtRisk }: PageOverviewProps) => (
  <div className="page">
    <div className="page-head">
      <div>
        <h1 className="page-title">Vue d'ensemble</h1>
        <div className="page-sub">
          Mis à jour il y a 2 minutes · Modèle v3.3 du 9 mai 2026 ·
          stacking 5 bases (LGB + XGB + GB + RF + CatBoost)
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <Button variant="secondary" icon="download">Exporter</Button>
        <Button variant="primary" icon="send">Lancer une campagne</Button>
      </div>
    </div>

    <div className="grid-4 mb-6">
      <KPICard
        label="Clients actifs"
        value={fmtNum(MOCK.KPIS.activeCustomers)}
        delta={MOCK.KPIS.variations.activeCustomers}
        icon="users"
        tone="brand"
      />
      <KPICard
        label="Churners prédits 30 j"
        value={fmtNum(MOCK.KPIS.predictedChurners30d)}
        delta={MOCK.KPIS.variations.predictedChurners30d}
        icon="alert"
        tone="high"
      />
      <KPICard
        label="Taux de churn prédit"
        value={MOCK.KPIS.predictedChurnRate.toString().replace(".", ",")}
        unit="%"
        delta={MOCK.KPIS.variations.predictedChurnRate}
        icon="target"
        tone="med"
      />
      <KPICard
        label="Revenu mensuel à risque"
        value={fmtNum(MOCK.KPIS.revenueAtRisk)}
        unit="€"
        delta={MOCK.KPIS.variations.revenueAtRisk}
        icon="money"
        tone="brand"
      />
    </div>

    <div className="grid-2 mb-6" style={{ gridTemplateColumns: "1.6fr 1fr" }}>
      <Card title="Évolution du taux de churn prédit" subtitle="12 derniers mois">
        <LineChart data={MOCK.CHURN_TREND} yField="rate" xField="month" />
      </Card>
      <Card title="Distribution des risques" subtitle="89 133 clients · seuil 0,329">
        <Histogram data={MOCK.RISK_DISTRIBUTION} threshold={0.329} />
      </Card>
    </div>

    <div className="grid-2" style={{ gridTemplateColumns: "1fr 1fr" }}>
      <Card title="Top 5 zones à risque" subtitle="Taux de churn prédit par région">
        <BarChartH
          data={MOCK.TOP_AREAS.map((a) => ({ label: a.area, value: a.rate }))}
          suffix=" %"
        />
      </Card>
      <Card
        title="Actions urgentes"
        subtitle="3 alertes nécessitent une revue"
        action={
          <Button variant="ghost" size="sm" iconRight="arrowR">
            Tout voir
          </Button>
        }
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {MOCK.URGENT_ALERTS.map((a, i) => (
            <div key={i} className={`alert-card alert-${a.type}`}>
              <div className="alert-icon">
                <Icon
                  name={
                    a.type === "high" ? "alert" : a.type === "med" ? "chart" : "info"
                  }
                  size={18}
                />
              </div>
              <div className="alert-body">
                <div className="alert-title">{a.title}</div>
                <div className="alert-desc">{a.desc}</div>
              </div>
              <button
                className="alert-cta"
                onClick={i === 0 ? goToAtRisk : undefined}
              >
                Voir <Icon name="arrowR" size={12} />
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  </div>
);
