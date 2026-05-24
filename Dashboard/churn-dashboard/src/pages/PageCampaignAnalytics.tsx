import { useNavigate } from "react-router-dom";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Icon } from "@/components/primitives/Icon";
import { BarChartH } from "@/components/charts/BarChartH";
import { DataState, EmptyState } from "@/components/primitives/States";
import { KPICard } from "@/components/primitives/KPICard";
import { useApi } from "@/hooks/useApi";
import { useT } from "@/context/LanguageContext";
import { campaignTypeLabelKey } from "@/i18n/apiLabels";
import { getCampaignAnalytics, getCampaignTypes } from "@/api/endpoints";
import { fmtNum } from "@/utils/format";

export const PageCampaignAnalytics = () => {
  const navigate = useNavigate();
  const t = useT();
  const analyticsQ = useApi((s) => getCampaignAnalytics(s), []);
  const typesQ = useApi((s) => getCampaignTypes(s), []);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{t("campaignAnalytics.title")}</h1>
          <div className="page-sub">{t("campaignAnalytics.subtitle")}</div>
        </div>
        <Button
          variant="secondary"
          icon="refresh"
          onClick={() => analyticsQ.refetch()}
        >
          {t("common.refresh")}
        </Button>
      </div>

      <DataState
        data={analyticsQ.data}
        loading={analyticsQ.loading}
        error={analyticsQ.error}
        onRetry={analyticsQ.refetch}
      >
        {(a) =>
          a.totalCampaigns === 0 ? (
            <Card title={t("campaignAnalytics.emptyTitle")}>
              <EmptyState message={t("campaignAnalytics.emptyDesc")} />
              <div style={{ textAlign: "center", marginTop: 16 }}>
                <Button
                  variant="primary"
                  icon="send"
                  onClick={() => navigate("/at-risk")}
                >
                  {t("campaignAnalytics.goAtRisk")}
                </Button>
              </div>
            </Card>
          ) : (
            <>
              {/* KPIs globaux */}
              <div className="grid-4 mb-6">
                <KPICard
                  label={t("campaignAnalytics.kpi.total")}
                  value={fmtNum(a.totalCampaigns)}
                  icon="send"
                  tone="brand"
                />
                <KPICard
                  label={t("campaignAnalytics.kpi.cost")}
                  value={fmtNum(Math.round(a.totalCost))}
                  unit="€"
                  icon="money"
                  tone="med"
                />
                <KPICard
                  label={t("campaignAnalytics.kpi.saved")}
                  value={fmtNum(Math.round(a.totalEstimatedSaved))}
                  unit="€"
                  icon="target"
                  tone="brand"
                />
                <KPICard
                  label={t("campaignAnalytics.kpi.roi")}
                  value={`${a.overallRoi.toFixed(2).replace(".", ",")}×`}
                  icon="trendingUp"
                  tone={a.overallRoi > 1 ? "brand" : "high"}
                />
              </div>

              <div className="grid-2 mb-4">
                {/* Statuts */}
                <Card
                  title={t("campaignAnalytics.byStatus.title")}
                  subtitle={t("campaignAnalytics.byStatus.subtitle")}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {Object.entries(a.byStatus).map(([status, count]) => (
                      <div
                        key={status}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "12px 16px",
                          background: "var(--bg-muted)",
                          borderRadius: 8,
                        }}
                      >
                        <div style={{ fontSize: 14, fontWeight: 500 }}>
                          {t(`campaign.status.${status}` as never)}
                        </div>
                        <div
                          style={{
                            fontSize: 18, fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                            color: "var(--essai-blue-700)",
                          }}
                        >
                          {fmtNum(count)}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Net économique */}
                <Card
                  title={t("campaignAnalytics.net.title")}
                  subtitle={t("campaignAnalytics.net.subtitle")}
                >
                  <div style={{ padding: 12 }}>
                    <div
                      style={{
                        fontSize: 36, fontWeight: 700,
                        color: a.totalEstimatedNet > 0 ? "var(--risk-low-fg)" : "var(--risk-high-fg)",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {a.totalEstimatedNet > 0 ? "+" : ""}
                      {fmtNum(Math.round(a.totalEstimatedNet))} €
                    </div>
                    <div style={{ fontSize: 13, color: "var(--fg-3)", marginTop: 8 }}>
                      {t("campaignAnalytics.net.formula", {
                        saved: fmtNum(Math.round(a.totalEstimatedSaved)),
                        cost: fmtNum(Math.round(a.totalCost)),
                      })}
                    </div>
                    <div
                      style={{
                        marginTop: 16, fontSize: 11, color: "var(--fg-3)",
                        lineHeight: 1.5,
                      }}
                    >
                      <Icon name="info" size={11} /> {t("campaignAnalytics.net.note")}
                    </div>
                  </div>
                </Card>
              </div>

              {/* Par type */}
              <Card
                title={t("campaignAnalytics.byType.title")}
                subtitle={t("campaignAnalytics.byType.subtitle")}
                className="mb-4"
              >
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t("campaignAnalytics.byType.col.type")}</th>
                      <th className="right">{t("campaignAnalytics.byType.col.count")}</th>
                      <th className="right">{t("campaignAnalytics.byType.col.customers")}</th>
                      <th className="right">{t("campaignAnalytics.byType.col.cost")}</th>
                      <th className="right">{t("campaignAnalytics.byType.col.saved")}</th>
                      <th className="right">{t("campaignAnalytics.byType.col.roi")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.byType.map((bt) => {
                      return (
                        <tr key={bt.type}>
                          <td>
                            <strong>{t(campaignTypeLabelKey(bt.type))}</strong>
                          </td>
                          <td className="right">{fmtNum(bt.count)}</td>
                          <td className="right">{fmtNum(bt.totalCustomers)}</td>
                          <td className="right">{fmtNum(Math.round(bt.totalCost))} €</td>
                          <td className="right">{fmtNum(Math.round(bt.totalSaved))} €</td>
                          <td
                            className="right"
                            style={{
                              fontWeight: 600,
                              color: bt.avgRoi > 1 ? "var(--risk-low-fg)" : "var(--risk-high-fg)",
                            }}
                          >
                            {bt.avgRoi.toFixed(2).replace(".", ",")}×
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Card>

              {/* ROI moyen par type — barchart */}
              <Card
                title={t("campaignAnalytics.roiChart.title")}
                subtitle={t("campaignAnalytics.roiChart.subtitle")}
              >
                <BarChartH
                  data={a.byType.map((bt) => ({
                    label: t(campaignTypeLabelKey(bt.type)),
                    value: bt.avgRoi,
                  }))}
                  suffix="×"
                />
              </Card>
            </>
          )
        }
      </DataState>
    </div>
  );
};
