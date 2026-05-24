import { useNavigate } from "react-router-dom";
import { fmtNum, fmtScore } from "@/utils/format";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Icon } from "@/components/primitives/Icon";
import { BarChartH } from "@/components/charts/BarChartH";
import { Curve } from "@/components/charts/Curve";
import { DataState } from "@/components/primitives/States";
import { useApi } from "@/hooks/useApi";
import { useT } from "@/context/LanguageContext";
import { toast } from "@/App";
import {
  getFeatureImportance, getModelMetrics, getPrCurve, getRocCurve,
} from "@/api/endpoints";

export const PageInsights = () => {
  const navigate = useNavigate();
  const t = useT();
  const metricsQ = useApi((s) => getModelMetrics(s), []);
  const importanceQ = useApi((s) => getFeatureImportance(s), []);
  const rocQ = useApi((s) => getRocCurve(s), []);
  const prQ = useApi((s) => getPrCurve(s), []);

  return (
    <div className="page">
      <DataState
        data={metricsQ.data}
        loading={metricsQ.loading}
        error={metricsQ.error}
        onRetry={metricsQ.refetch}
        height={400}
      >
        {(m) => {
          const cm = m.confusionMatrix;
          const total = cm.tp + cm.fp + cm.fn + cm.tn;
          const fprOp = cm.fp / (cm.fp + cm.tn);
          const tprOp = cm.tp / (cm.tp + cm.fn);

          const metrics: Array<[string, number]> = [
            ["ROC-AUC", m.rocAuc],
            ["F1", m.f1],
            ["Precision", m.precision],
            ["Recall", m.recall],
            ["Brier", m.brier],
            ["Accuracy", m.accuracy],
          ];

          return (
            <>
              <div className="page-head">
                <div>
                  <h1 className="page-title">{t("insights.title")}</h1>
                  <div className="page-sub">
                    {t("insights.subtitle", { threshold: fmtScore(m.optimalThreshold) })}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Button
                    variant="secondary"
                    onClick={() => navigate("/at-risk")}
                  >
                    {t("insights.viewReport")}
                  </Button>
                  <Button
                    variant="primary"
                    icon="refresh"
                    onClick={() => toast(t("insights.retrainToast"))}
                  >
                    {t("insights.retrain")}
                  </Button>
                </div>
              </div>

              <div
                className="grid-3 mb-4"
                style={{ gridTemplateColumns: "repeat(6,1fr)" }}
              >
                {metrics.map(([l, v]) => (
                  <div className="kpi-card" key={l}>
                    <div className="kpi-label">{l}</div>
                    <div
                      className="kpi-value"
                      style={{ fontSize: 26, marginTop: 8 }}
                    >
                      {v.toFixed(3).replace(".", ",")}
                    </div>
                  </div>
                ))}
              </div>

              <div
                className="grid-2 mb-4"
                style={{ gridTemplateColumns: "1.2fr 1fr" }}
              >
                <Card
                  title={t("insights.features.title")}
                  subtitle={t("insights.features.subtitle")}
                >
                  <DataState
                    data={importanceQ.data}
                    loading={importanceQ.loading}
                    error={importanceQ.error}
                    onRetry={importanceQ.refetch}
                  >
                    {(imp) => (
                      <BarChartH
                        data={imp.map((f) => ({
                          label: f.feature,
                          value: f.importance,
                        }))}
                      />
                    )}
                  </DataState>
                </Card>
                <Card
                  title={t("insights.confusion.title")}
                  subtitle={t("insights.confusion.subtitle", { n: fmtNum(total) })}
                >
                  <div className="confusion">
                    <div></div>
                    <ConfusionHead label={t("insights.confusion.predChurn")} />
                    <ConfusionHead label={t("insights.confusion.predStay")} />
                    <div className="confusion-head" style={{ display: "flex", alignItems: "center" }}>
                      {t("insights.confusion.actualChurn")}
                    </div>
                    <ConfusionCell
                      label={t("insights.confusion.tp")}
                      n={cm.tp} total={total} kind="low"
                    />
                    <ConfusionCell
                      label={t("insights.confusion.fn")}
                      n={cm.fn} total={total} kind="high"
                    />
                    <div className="confusion-head" style={{ display: "flex", alignItems: "center" }}>
                      {t("insights.confusion.actualStay")}
                    </div>
                    <ConfusionCell
                      label={t("insights.confusion.fp")}
                      n={cm.fp} total={total} kind="med"
                    />
                    <ConfusionCell
                      label={t("insights.confusion.tn")}
                      n={cm.tn} total={total} kind="muted"
                    />
                  </div>
                </Card>
              </div>

              <div className="grid-2">
                <Card
                  title={t("insights.roc.title")}
                  subtitle={t("insights.roc.subtitle", { threshold: fmtScore(m.optimalThreshold) })}
                >
                  <DataState
                    data={rocQ.data}
                    loading={rocQ.loading}
                    error={rocQ.error}
                    onRetry={rocQ.refetch}
                  >
                    {(roc) => (
                      <Curve
                        data={roc}
                        xField="fpr"
                        yField="tpr"
                        marker={{
                          x: parseFloat(fprOp.toFixed(3)),
                          y: parseFloat(tprOp.toFixed(3)),
                          label: t("insights.roc.markerLabel", { threshold: fmtScore(m.optimalThreshold) }),
                        }}
                      />
                    )}
                  </DataState>
                  <div
                    style={{
                      display: "flex",
                      gap: 24,
                      fontSize: 11,
                      color: "var(--fg-3)",
                      marginTop: 8,
                    }}
                  >
                    <span>{t("insights.roc.xLabel")}</span>
                    <span>{t("insights.roc.yLabel")}</span>
                  </div>
                </Card>
                <Card
                  title={t("insights.pr.title")}
                  subtitle={t("insights.pr.subtitle")}
                >
                  <DataState
                    data={prQ.data}
                    loading={prQ.loading}
                    error={prQ.error}
                    onRetry={prQ.refetch}
                  >
                    {(pr) => (
                      <Curve
                        data={pr}
                        xField="recall"
                        yField="precision"
                        color="var(--risk-med-600)"
                        marker={{ x: m.recall, y: m.precision, label: t("insights.pr.marker") }}
                      />
                    )}
                  </DataState>
                  <div
                    style={{
                      display: "flex",
                      gap: 24,
                      fontSize: 11,
                      color: "var(--fg-3)",
                      marginTop: 8,
                    }}
                  >
                    <span>{t("insights.pr.xLabel")}</span>
                    <span>{t("insights.pr.yLabel")}</span>
                  </div>
                </Card>
              </div>

              <div className="alert-card alert-info mt-4">
                <div className="alert-icon" aria-hidden="true">
                  <Icon name="info" size={18} />
                </div>
                <div className="alert-body">
                  <div className="alert-title">
                    {t("insights.summary.title", { date: m.lastTrainedAt })}
                  </div>
                  <div className="alert-desc">
                    {t("insights.summary.desc", {
                      threshold: fmtScore(m.optimalThreshold),
                      recall: m.recall.toFixed(3).replace(".", ","),
                      n: fmtNum(m.nTestSamples),
                    })}
                  </div>
                </div>
              </div>
            </>
          );
        }}
      </DataState>
    </div>
  );
};

const ConfusionHead = ({ label }: { label: string }) => (
  <div className="confusion-head center" style={{ textAlign: "center" }}>
    {label}
  </div>
);

interface ConfusionCellProps {
  label: string;
  n: number;
  total: number;
  kind: "low" | "med" | "high" | "muted";
}

const ConfusionCell = ({ label, n, total, kind }: ConfusionCellProps) => {
  const styles =
    kind === "low" ? { background: "var(--risk-low-bg)", color: "var(--risk-low-fg)" } :
    kind === "med" ? { background: "var(--risk-med-bg)", color: "var(--risk-med-fg)" } :
    kind === "high" ? { background: "var(--risk-high-bg)", color: "var(--risk-high-fg)" } :
    { background: "var(--bg-subtle)", color: "var(--fg-1)" };
  return (
    <div className="confusion-cell" style={styles}>
      <div className="lab">{label}</div>
      <div className="val">{fmtNum(n)}</div>
      <div style={{ fontSize: 11, opacity: 0.8 }}>
        {((n / total) * 100).toFixed(1).replace(".", ",")} %
      </div>
    </div>
  );
};
