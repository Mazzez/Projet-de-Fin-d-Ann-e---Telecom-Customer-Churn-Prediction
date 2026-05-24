import { fmtNum, fmtPct } from "@/utils/format";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Badge } from "@/components/primitives/Badge";
import { ScoreBadge } from "@/components/primitives/ScoreBadge";
import { Heatmap } from "@/components/charts/Heatmap";
import { BarChartH } from "@/components/charts/BarChartH";
import { Funnel } from "@/components/charts/Funnel";
import { DataState } from "@/components/primitives/States";
import { useApi } from "@/hooks/useApi";
import { useT } from "@/context/LanguageContext";
import { exportCsv } from "@/utils/csv";
import { toast } from "@/App";
import {
  getCohorts, getFunnel, getHeatmap, getSegments,
} from "@/api/endpoints";
import type { TenureGroup } from "@/api/types";

const TENURE_LABEL: Record<TenureGroup, string> = {
  "0_12": "0–12",
  "12_24": "12–24",
  "24_36": "24–36",
  "36_plus": "36+",
};

export const PageCohort = () => {
  const t = useT();
  const heatmapQ = useApi((s) => getHeatmap(s), []);
  const cohortsQ = useApi((s) => getCohorts(s), []);
  const funnelQ = useApi((s) => getFunnel(s), []);
  const segmentsQ = useApi((s) => getSegments(s), []);

  const handleExport = () => {
    if (!segmentsQ.data) return;
    exportCsv(
      "segments",
      [
        { key: "segment", header: t("cohort.segments.col.segment") },
        { key: "count", header: t("cohort.segments.col.count") },
        { key: "churnRate", header: t("cohort.segments.col.churnRate") },
        { key: "arpu", header: t("cohort.segments.col.arpu") },
        { key: "tenure", header: t("cohort.segments.col.tenure") },
        { key: "score", header: t("cohort.segments.col.score") },
      ],
      segmentsQ.data,
    );
    toast(t("cohort.exportToast"));
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{t("cohort.title")}</h1>
          <div className="page-sub">{t("cohort.subtitle")}</div>
        </div>
        <Button variant="secondary" icon="download" onClick={handleExport}>
          {t("common.export")}
        </Button>
      </div>

      <Card
        title={t("cohort.heatmap.title")}
        subtitle={t("cohort.heatmap.subtitle")}
        className="mb-4"
      >
        <DataState
          data={heatmapQ.data}
          loading={heatmapQ.loading}
          error={heatmapQ.error}
          onRetry={heatmapQ.refetch}
        >
          {(hm) => (
            <Heatmap
              rows={hm.tenureGroups}
              cols={hm.areas}
              getValue={(r, c) => {
                const cell = hm.cells.find((x) => x.tenureGroup === r && x.area === c);
                return cell ? cell.rate : 0;
              }}
              formatRow={(r) => `${TENURE_LABEL[r as TenureGroup]} ${t("cohort.monthsShort")}`}
              formatCol={(c) => (c.length > 18 ? c.slice(0, 16) + "…" : c)}
            />
          )}
        </DataState>
      </Card>

      <div className="grid-2 mb-4">
        <Card title={t("cohort.bar.title")} subtitle={t("cohort.bar.subtitle")}>
          <DataState
            data={cohortsQ.data}
            loading={cohortsQ.loading}
            error={cohortsQ.error}
            onRetry={cohortsQ.refetch}
          >
            {(cohorts) => (
              <BarChartH
                data={cohorts.map((c) => ({
                  label: `${TENURE_LABEL[c.tenureGroup]} ${t("cohort.monthsShort")}`,
                  value: c.predicted * 100,
                }))}
                suffix=" %"
              />
            )}
          </DataState>
        </Card>
        <Card title={t("cohort.funnel.title")} subtitle={t("cohort.funnel.subtitle")}>
          <DataState
            data={funnelQ.data}
            loading={funnelQ.loading}
            error={funnelQ.error}
            onRetry={funnelQ.refetch}
          >
            {(funnel) => <Funnel data={funnel} />}
          </DataState>
        </Card>
      </div>

      <Card title={t("cohort.segments.title")} subtitle={t("cohort.segments.subtitle")}>
        <DataState
          data={segmentsQ.data}
          loading={segmentsQ.loading}
          error={segmentsQ.error}
          onRetry={segmentsQ.refetch}
        >
          {(segments) => (
            <table className="table" aria-label={t("cohort.segments.label")}>
              <thead>
                <tr>
                  <th>{t("cohort.segments.col.segment")}</th>
                  <th className="right">{t("cohort.segments.col.count")}</th>
                  <th className="right">{t("cohort.segments.col.churnRate")}</th>
                  <th className="right">{t("cohort.segments.col.arpu")}</th>
                  <th className="right">{t("cohort.segments.col.tenure")}</th>
                  <th className="right">{t("cohort.segments.col.score")}</th>
                </tr>
              </thead>
              <tbody>
                {segments.map((s) => (
                  <tr key={s.segment}>
                    <td><strong>{s.segment}</strong></td>
                    <td className="right">{fmtNum(s.count)}</td>
                    <td className="right">
                      <Badge
                        tone={s.churnRate > 50 ? "high" : s.churnRate > 40 ? "med" : "low"}
                      >
                        {fmtPct(s.churnRate)}
                      </Badge>
                    </td>
                    <td className="right">{s.arpu} €</td>
                    <td className="right">
                      {s.tenure} {t("cohort.monthsShort")}
                    </td>
                    <td className="right"><ScoreBadge score={s.score} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </DataState>
      </Card>
    </div>
  );
};
