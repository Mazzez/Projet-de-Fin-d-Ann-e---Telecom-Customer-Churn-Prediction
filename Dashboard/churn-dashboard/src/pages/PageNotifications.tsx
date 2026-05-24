import { useNavigate } from "react-router-dom";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Icon } from "@/components/primitives/Icon";
import { Badge } from "@/components/primitives/Badge";
import { DataState, EmptyState } from "@/components/primitives/States";
import { useApi } from "@/hooks/useApi";
import { useLanguage, useT } from "@/context/LanguageContext";
import { listCampaigns, getUrgentAlerts } from "@/api/endpoints";
import { campaignTypeLabelKey } from "@/i18n/apiLabels";
import { fmtNum } from "@/utils/format";
import type { CampaignStatus } from "@/api/types";

const STATUS_TONE: Record<CampaignStatus, "low" | "med" | "high"> = {
  pending: "med",
  sending: "med",
  completed: "low",
  cancelled: "high",
};

export const PageNotifications = () => {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const t = useT();
  const alertsQ = useApi((s) => getUrgentAlerts(s), []);
  const campaignsQ = useApi((s) => listCampaigns({ limit: 50 }, s), []);

  const total =
    (alertsQ.data?.length ?? 0) + (campaignsQ.data?.items.length ?? 0);

  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const formatDateTime = (iso: string): string => {
    try {
      return new Date(iso).toLocaleString(locale, {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const relativeTime = (iso: string): string => {
    const ms = Date.now() - new Date(iso).getTime();
    const sec = Math.floor(ms / 1000);
    if (sec < 60) return t("notif.relative.now");
    const min = Math.floor(sec / 60);
    if (min < 60) return t("notif.relative.min", { n: min });
    const h = Math.floor(min / 60);
    if (h < 24) return t("notif.relative.hour", { n: h });
    const d = Math.floor(h / 24);
    return t("notif.relative.day", { n: d });
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{t("notif.title")}</h1>
          <div className="page-sub">
            {total > 0
              ? t("notif.subtitle", {
                  total,
                  alerts: alertsQ.data?.length ?? 0,
                  campaigns: campaignsQ.data?.items.length ?? 0,
                })
              : t("notif.subtitleEmpty")}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button
            variant="secondary"
            icon="trendingUp"
            onClick={() => navigate("/campaigns")}
          >
            {t("sidebar.campaignAnalytics")}
          </Button>
          <Button
            variant="ghost"
            icon="refresh"
            onClick={() => {
              alertsQ.refetch();
              campaignsQ.refetch();
            }}
          >
            {t("common.refresh")}
          </Button>
        </div>
      </div>

      {/* ------------------------------------------------------------ Alerts */}
      <Card
        title={t("notif.alerts.title")}
        subtitle={t("notif.alerts.subtitle")}
        className="mb-4"
      >
        <DataState
          data={alertsQ.data}
          loading={alertsQ.loading}
          error={alertsQ.error}
          onRetry={alertsQ.refetch}
        >
          {(alerts) =>
            alerts.length === 0 ? (
              <EmptyState message={t("notif.alerts.empty")} />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {alerts.map((a, i) => (
                  <div
                    key={i}
                    className={`alert-card alert-${a.type}`}
                    role="alert"
                  >
                    <div className="alert-icon" aria-hidden="true">
                      <Icon
                        name={
                          a.type === "high" ? "alert" :
                          a.type === "med" ? "chart" : "info"
                        }
                        size={18}
                      />
                    </div>
                    <div className="alert-body">
                      <div className="alert-title">{a.title}</div>
                      <div className="alert-desc">{a.desc}</div>
                    </div>
                    {a.type !== "info" && (
                      <button
                        className="alert-cta"
                        type="button"
                        onClick={() => navigate("/at-risk")}
                      >
                        {t("notif.alerts.investigate")} <Icon name="arrowR" size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )
          }
        </DataState>
      </Card>

      {/* --------------------------------------------------------- Campaigns */}
      <Card
        title={t("notif.campaigns.title")}
        subtitle={t("notif.campaigns.subtitle")}
      >
        <DataState
          data={campaignsQ.data}
          loading={campaignsQ.loading}
          error={campaignsQ.error}
          onRetry={campaignsQ.refetch}
        >
          {(campaigns) =>
            campaigns.items.length === 0 ? (
              <EmptyState message={t("notif.campaigns.empty")} />
            ) : (
              <table className="table" aria-label={t("notif.campaigns.tableLabel")}>
                <thead>
                  <tr>
                    <th>{t("notif.campaigns.col.id")}</th>
                    <th>{t("notif.campaigns.col.type")}</th>
                    <th className="right">{t("notif.campaigns.col.count")}</th>
                    <th className="right">{t("notif.campaigns.col.cost")}</th>
                    <th className="right">{t("notif.campaigns.col.roi")}</th>
                    <th>{t("notif.campaigns.col.status")}</th>
                    <th>{t("notif.campaigns.col.sentAt")}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.items.map((c) => {
                    return (
                      <tr
                        key={c.campaignId}
                        style={{ cursor: "pointer" }}
                        onClick={() => navigate(`/campaigns/${c.campaignId}`)}
                      >
                        <td className="cell-id">{c.campaignId}</td>
                        <td>{t(campaignTypeLabelKey(c.type))}</td>
                        <td className="right">{fmtNum(c.customerIds.length)}</td>
                        <td className="right">{fmtMoney(c.totalCost)} €</td>
                        <td
                          className="right"
                          style={{
                            fontWeight: 600,
                            color: c.estimatedRoi > 1
                              ? "var(--risk-low-fg)"
                              : "var(--risk-high-fg)",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {c.estimatedRoi.toFixed(2).replace(".", ",")}×
                        </td>
                        <td>
                          <Badge tone={STATUS_TONE[c.status]}>
                            {t(`campaign.status.${c.status}`)}
                          </Badge>
                        </td>
                        <td
                          style={{ fontSize: 12, color: "var(--fg-3)" }}
                          title={c.createdAt}
                        >
                          {relativeTime(c.createdAt)} · {formatDateTime(c.createdAt)}
                        </td>
                        <td>
                          <Icon name="arrowR" size={12} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
          }
        </DataState>
      </Card>
    </div>
  );
};

const fmtMoney = (n: number): string => {
  if (n < 10) return n.toFixed(2).replace(".", ",");
  return fmtNum(Math.round(n));
};
