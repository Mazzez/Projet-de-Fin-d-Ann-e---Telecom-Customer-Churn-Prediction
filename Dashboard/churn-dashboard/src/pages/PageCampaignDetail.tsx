import { useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Icon, type IconName } from "@/components/primitives/Icon";
import { Badge } from "@/components/primitives/Badge";
import { DataState } from "@/components/primitives/States";
import { useApi, useMutation } from "@/hooks/useApi";
import { useLanguage, useT } from "@/context/LanguageContext";
import { campaignTypeLabelKey, factorLabel } from "@/i18n/apiLabels";
import {
  cancelCampaign, getCampaign, getCampaignTypes, listCustomers,
  updateCampaignStatus,
} from "@/api/endpoints";
import { fmtNum } from "@/utils/format";
import { toast } from "@/App";
import type { Campaign, CampaignStatus } from "@/api/types";

const STATUS_TONE: Record<CampaignStatus, "low" | "med" | "high"> = {
  pending: "med",
  sending: "med",
  completed: "low",
  cancelled: "high",
};

export const PageCampaignDetail = () => {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const t = useT();
  const { lang } = useLanguage();

  const campaignQ = useApi((s) => getCampaign(id, s), [id]);
  const typesQ = useApi((s) => getCampaignTypes(s), []);

  // Charge les détails des clients ciblés (un seul appel filtrant par ID)
  const customersQ = useApi(
    async (s) => {
      const c = campaignQ.data;
      if (!c) return [];
      // On charge tous les clients du sample puis on filtre — c'est OK pour 200 max
      const all = await listCustomers({ limit: 200 }, s);
      return all.items.filter((cu) => c.customerIds.includes(cu.customerId));
    },
    [campaignQ.data?.campaignId],
  );

  const cancelMut = useMutation(() => cancelCampaign(id));
  const sendMut = useMutation(() => updateCampaignStatus(id, "sending"));
  const completeMut = useMutation(() => updateCampaignStatus(id, "completed"));

  const handleCancel = async () => {
    try {
      await cancelMut.mutate(undefined);
      toast(t("campaign.detail.cancelled"));
      campaignQ.refetch();
    } catch (err) {
      toast((err as Error).message);
    }
  };

  const handleSend = async () => {
    try {
      await sendMut.mutate(undefined);
      toast(t("campaign.detail.sending"));
      campaignQ.refetch();
    } catch (err) {
      toast((err as Error).message);
    }
  };

  const handleComplete = async () => {
    try {
      await completeMut.mutate(undefined);
      toast(t("campaign.detail.completed"));
      campaignQ.refetch();
    } catch (err) {
      toast((err as Error).message);
    }
  };

  const formatDateTime = (iso: string | null): string => {
    if (!iso) return "—";
    return new Date(iso).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", {
      day: "2-digit", month: "short", year: "2-digit",
      hour: "2-digit", minute: "2-digit",
    });
  };

  return (
    <div className="page">
      <div style={{ marginBottom: 16 }}>
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          onClick={() => navigate("/notifications")}
          style={{ paddingLeft: 0 }}
        >
          <Icon name="chevL" size={12} /> {t("campaign.detail.back")}
        </button>
      </div>

      <DataState
        data={campaignQ.data}
        loading={campaignQ.loading}
        error={campaignQ.error}
        onRetry={campaignQ.refetch}
        height={400}
      >
        {(c) => {
          const typeInfo = typesQ.data?.find((ti) => ti.code === c.type);
          return (
            <>
              {/* Header card */}
              <Card padding={true} className="mb-4">
                <div
                  style={{
                    display: "flex", justifyContent: "space-between",
                    alignItems: "flex-start", gap: 24, flexWrap: "wrap",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 280 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div
                        style={{
                          width: 44, height: 44, borderRadius: 10,
                          background: "var(--bg-muted)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          color: "var(--essai-blue-700)",
                        }}
                      >
                        <Icon
                          name={(typeInfo?.channelIcon ?? "send") as IconName}
                          size={20}
                        />
                      </div>
                      <div>
                        <div
                          style={{
                            fontSize: 12, color: "var(--fg-3)",
                            fontFamily: "JetBrains Mono",
                          }}
                        >
                          {c.campaignId}
                        </div>
                        <div
                          style={{
                            fontSize: 20, fontWeight: 600, color: "var(--fg-1)",
                          }}
                        >
                          {t(campaignTypeLabelKey(c.type))}
                        </div>
                      </div>
                      <Badge tone={STATUS_TONE[c.status]}>
                        {t(`campaign.status.${c.status}`)}
                      </Badge>
                    </div>
                    <div style={{ display: "flex", gap: 32, marginTop: 20, flexWrap: "wrap" }}>
                      <Metric
                        label={t("campaign.detail.customers")}
                        value={fmtNum(c.customerIds.length)}
                      />
                      <Metric
                        label={t("campaign.detail.cost")}
                        value={`${formatMoney(c.totalCost)} €`}
                        tone="med"
                      />
                      <Metric
                        label={t("campaign.detail.saved")}
                        value={`${formatMoney(c.estimatedRevenueSaved)} €`}
                        tone="low"
                      />
                      <Metric
                        label={t("campaign.detail.roi")}
                        value={`${c.estimatedRoi.toFixed(2).replace(".", ",")}×`}
                        tone={c.estimatedRoi > 1 ? "low" : "high"}
                      />
                      <Metric
                        label={t("campaign.detail.costPerCustomer")}
                        value={`${formatMoney(c.costPerCustomer)} €`}
                      />
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {c.status === "pending" && (
                      <Button
                        variant="primary"
                        icon="send"
                        onClick={handleSend}
                        disabled={sendMut.loading}
                      >
                        {sendMut.loading ? t("common.sending") : t("campaign.detail.startSend")}
                      </Button>
                    )}
                    {c.status === "sending" && (
                      <Button
                        variant="primary"
                        icon="check"
                        onClick={handleComplete}
                        disabled={completeMut.loading}
                      >
                        {completeMut.loading ? t("common.sending") : t("campaign.detail.markCompleted")}
                      </Button>
                    )}
                    {(c.status === "pending" || c.status === "sending") && (
                      <Button
                        variant="secondary"
                        onClick={handleCancel}
                        disabled={cancelMut.loading}
                      >
                        {t("campaign.detail.cancelBtn")}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>

              {/* Timeline + Message */}
              <div className="grid-2 mb-4" style={{ gridTemplateColumns: "1fr 1.2fr" }}>
                <Card title={t("campaign.detail.timeline")} subtitle={t("campaign.detail.timelineSub")}>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    <TimelineItem
                      label={t("campaign.detail.tl.created")}
                      date={formatDateTime(c.createdAt)}
                      done
                    />
                    <TimelineItem
                      label={t("campaign.detail.tl.sent")}
                      date={formatDateTime(c.sentAt)}
                      done={!!c.sentAt}
                    />
                    <TimelineItem
                      label={t("campaign.detail.tl.completed")}
                      date={formatDateTime(c.completedAt)}
                      done={!!c.completedAt}
                    />
                    {c.cancelledAt && (
                      <TimelineItem
                        label={t("campaign.detail.tl.cancelled")}
                        date={formatDateTime(c.cancelledAt)}
                        done
                        tone="high"
                      />
                    )}
                  </ul>
                </Card>
                <Card title={t("campaign.detail.message")} subtitle={t(campaignTypeLabelKey(c.type))}>
                  <pre
                    style={{
                      whiteSpace: "pre-wrap",
                      fontFamily: "var(--font-sans)",
                      fontSize: 13,
                      lineHeight: 1.6,
                      margin: 0,
                      padding: 14,
                      background: "var(--bg-muted)",
                      borderRadius: 8,
                      color: "var(--fg-1)",
                    }}
                  >
                    {c.message}
                  </pre>
                </Card>
              </div>

              {/* Customer list */}
              <Card
                title={t("campaign.detail.targetedCustomers")}
                subtitle={t("campaign.detail.targetedSub", { n: c.customerIds.length })}
              >
                <DataState
                  data={customersQ.data}
                  loading={customersQ.loading}
                  error={customersQ.error}
                  onRetry={customersQ.refetch}
                >
                  {(customers) => (
                    <table className="table" aria-label={t("campaign.detail.targetedCustomers")}>
                      <thead>
                        <tr>
                          <th>{t("atrisk.table.id")}</th>
                          <th className="center">{t("atrisk.table.score")}</th>
                          <th className="right">{t("atrisk.table.arpu")}</th>
                          <th>{t("atrisk.table.area")}</th>
                          <th>{t("atrisk.table.topFactor")}</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {customers.map((cu) => (
                          <tr key={cu.customerId}>
                            <td className="cell-id">{cu.customerId}</td>
                            <td className="center">
                              {cu.churnProbability.toFixed(2).replace(".", ",")}
                            </td>
                            <td className="right">{cu.arpu.toFixed(1).replace(".", ",")} €</td>
                            <td style={{ fontSize: 12, color: "var(--fg-2)" }}>{cu.area}</td>
                            <td>{factorLabel(cu.topRiskFactor, t)}</td>
                            <td>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => navigate(`/customers/${cu.customerId}`)}
                              >
                                {t("common.viewProfile")}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </DataState>
              </Card>
            </>
          );
        }}
      </DataState>
    </div>
  );
};

// ----------------------------------------------------------------
// Sous-composants
// ----------------------------------------------------------------
interface MetricProps {
  label: string;
  value: string;
  tone?: "low" | "med" | "high";
}

const Metric = ({ label, value, tone }: MetricProps) => {
  const color =
    tone === "high" ? "var(--risk-high-fg)" :
    tone === "med" ? "var(--risk-med-fg)" :
    tone === "low" ? "var(--risk-low-fg)" :
    "var(--fg-1)";
  return (
    <div>
      <div className="stat-label">{label}</div>
      <div
        style={{
          fontSize: 20, fontWeight: 700, marginTop: 4,
          color, fontVariantNumeric: "tabular-nums",
        }}
      >
        {value}
      </div>
    </div>
  );
};

interface TimelineItemProps {
  label: string;
  date: string;
  done: boolean;
  tone?: "low" | "med" | "high";
}

const TimelineItem = ({ label, date, done, tone }: TimelineItemProps) => {
  const dotColor =
    tone === "high" ? "var(--risk-high-600)" :
    done ? "var(--essai-blue-700)" : "var(--border-2)";
  return (
    <li
      style={{
        display: "flex",
        gap: 12,
        padding: "10px 0",
        borderBottom: "1px solid var(--border-2)",
        alignItems: "center",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: 10, height: 10, borderRadius: "50%",
          background: dotColor, flexShrink: 0,
        }}
      />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, color: done ? "var(--fg-1)" : "var(--fg-3)", fontWeight: 500 }}>
          {label}
        </div>
        <div style={{ fontSize: 11, color: "var(--fg-3)" }}>{date}</div>
      </div>
    </li>
  );
};

const formatMoney = (n: number): string => {
  if (n < 10) return n.toFixed(2).replace(".", ",");
  return fmtNum(Math.round(n));
};
