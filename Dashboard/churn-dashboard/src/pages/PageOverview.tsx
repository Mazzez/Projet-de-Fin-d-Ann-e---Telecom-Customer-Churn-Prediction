import { useNavigate } from "react-router-dom";
import { fmtNum } from "@/utils/format";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";
import { KPICard } from "@/components/primitives/KPICard";
import { Icon } from "@/components/primitives/Icon";
import { LineChart } from "@/components/charts/LineChart";
import { BarChartH } from "@/components/charts/BarChartH";
import { Histogram } from "@/components/charts/Histogram";
import { DataState } from "@/components/primitives/States";
import { useApi } from "@/hooks/useApi";
import { useT } from "@/context/LanguageContext";
import {
  getKpis, getModelMetrics, getRiskDistribution, getTopAreas, getTrend, getUrgentAlerts,
} from "@/api/endpoints";
import { toast } from "@/App";

export const PageOverview = () => {
  const navigate = useNavigate();
  const t = useT();
  const kpisQ = useApi((s) => getKpis(s), []);
  const metricsQ = useApi((s) => getModelMetrics(s), []);
  const trendQ = useApi((s) => getTrend(s), []);
  const distQ = useApi((s) => getRiskDistribution(s), []);
  const areasQ = useApi((s) => getTopAreas(s), []);
  const alertsQ = useApi((s) => getUrgentAlerts(s), []);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{t("overview.title")}</h1>
          <div className="page-sub">
            {metricsQ.data
              ? t("overview.subtitle", {
                  date: metricsQ.data.lastTrainedAt,
                  threshold: metricsQ.data.optimalThreshold.toFixed(3).replace(".", ","),
                })
              : t("overview.loadingMeta")}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button
            variant="secondary"
            icon="download"
            onClick={() => toast(t("overview.exportToast"))}
          >
            {t("common.export")}
          </Button>
          <Button
            variant="primary"
            icon="send"
            onClick={() => navigate("/at-risk")}
          >
            {t("overview.startCampaign")}
          </Button>
        </div>
      </div>

      <DataState
        data={kpisQ.data}
        loading={kpisQ.loading}
        error={kpisQ.error}
        onRetry={kpisQ.refetch}
        height={120}
      >
        {(kpis) => (
          <div className="grid-4 mb-6">
            <KPICard
              label={t("overview.kpi.active")}
              value={fmtNum(kpis.activeCustomers)}
              delta={kpis.variations.activeCustomers}
              icon="users"
              tone="brand"
            />
            <KPICard
              label={t("overview.kpi.highRisk")}
              value={fmtNum(kpis.predictedChurners30d)}
              delta={kpis.variations.predictedChurners30d}
              icon="alert"
              tone="high"
            />
            <KPICard
              label={t("overview.kpi.rate")}
              value={kpis.predictedChurnRate.toFixed(2).replace(".", ",")}
              unit="%"
              delta={kpis.variations.predictedChurnRate}
              icon="target"
              tone="med"
            />
            <KPICard
              label={t("overview.kpi.revenue")}
              value={fmtNum(kpis.revenueAtRisk)}
              unit="€"
              delta={kpis.variations.revenueAtRisk}
              icon="money"
              tone="brand"
            />
          </div>
        )}
      </DataState>

      <div className="grid-2 mb-6" style={{ gridTemplateColumns: "1.6fr 1fr" }}>
        <Card title={t("overview.trend.title")} subtitle={t("overview.trend.subtitle")}>
          <DataState
            data={trendQ.data}
            loading={trendQ.loading}
            error={trendQ.error}
            onRetry={trendQ.refetch}
          >
            {(trend) => <LineChart data={trend} yField="rate" xField="month" />}
          </DataState>
        </Card>
        <Card
          title={t("overview.dist.title")}
          subtitle={
            metricsQ.data
              ? t("overview.dist.subtitle", {
                  n: fmtNum(metricsQ.data.nTestSamples),
                  threshold: metricsQ.data.optimalThreshold.toFixed(3).replace(".", ","),
                })
              : t("overview.dist.fallback")
          }
        >
          <DataState
            data={distQ.data}
            loading={distQ.loading}
            error={distQ.error}
            onRetry={distQ.refetch}
          >
            {(dist) => (
              <Histogram
                data={dist}
                threshold={metricsQ.data?.optimalThreshold ?? 0.329}
              />
            )}
          </DataState>
        </Card>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <Card title={t("overview.topAreas.title")} subtitle={t("overview.topAreas.subtitle")}>
          <DataState
            data={areasQ.data}
            loading={areasQ.loading}
            error={areasQ.error}
            onRetry={areasQ.refetch}
          >
            {(areas) => (
              <BarChartH
                data={areas.map((a) => ({ label: a.area, value: a.rate }))}
                suffix=" %"
              />
            )}
          </DataState>
        </Card>
        <Card
          title={t("overview.alerts.title")}
          subtitle={t("overview.alerts.subtitle", { n: alertsQ.data?.length ?? 0 })}
          action={
            <Button variant="ghost" size="sm" iconRight="arrowR" onClick={() => navigate("/at-risk")}>
              {t("common.viewAll")}
            </Button>
          }
        >
          <DataState
            data={alertsQ.data}
            loading={alertsQ.loading}
            error={alertsQ.error}
            onRetry={alertsQ.refetch}
          >
            {(alerts) => (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {alerts.map((a, i) => (
                  <div key={i} className={`alert-card alert-${a.type}`} role="alert">
                    <div className="alert-icon" aria-hidden="true">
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
                      type="button"
                      onClick={() => navigate("/at-risk")}
                    >
                      {t("notif.alerts.investigate")} <Icon name="arrowR" size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </DataState>
        </Card>
      </div>
    </div>
  );
};
