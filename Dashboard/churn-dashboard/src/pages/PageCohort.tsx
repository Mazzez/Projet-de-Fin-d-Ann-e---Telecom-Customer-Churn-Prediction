import { MOCK } from "@/data/mock";
import { fmtNum, fmtPct } from "@/utils/format";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Badge } from "@/components/primitives/Badge";
import { ScoreBadge } from "@/components/primitives/ScoreBadge";
import { Heatmap } from "@/components/charts/Heatmap";
import { BarChartH } from "@/components/charts/BarChartH";
import { Funnel } from "@/components/charts/Funnel";
import type { TenureGroup } from "@/data/types";

const TENURE_LABEL: Record<TenureGroup, string> = {
  "0_12": "0–12",
  "12_24": "12–24",
  "24_36": "24–36",
  "36_plus": "36+",
};

export const PageCohort = () => {
  const cols = MOCK.HEATMAP_AREAS.slice(0, 6);
  const rows = MOCK.TENURE_GROUPS;
  const getValue = (r: TenureGroup, c: string): number => {
    const cell = MOCK.HEATMAP.find((h) => h.tenureGroup === r && h.area === c);
    return cell ? cell.rate : 0;
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Cohortes</h1>
          <div className="page-sub">
            Analyse comparative par segment et région
          </div>
        </div>
        <Button variant="secondary" icon="download">
          Exporter
        </Button>
      </div>

      <Card
        title="Taux de churn observé × prédit"
        subtitle="Tranches d'ancienneté × régions"
        className="mb-4"
      >
        <Heatmap
          rows={rows}
          cols={cols}
          getValue={getValue}
          formatRow={(r) => `${TENURE_LABEL[r]} mois`}
          formatCol={(c) => (c.length > 18 ? c.slice(0, 16) + "…" : c)}
        />
      </Card>

      <div className="grid-2 mb-4">
        <Card title="Taux de churn par ancienneté" subtitle="Observé vs prédit">
          <BarChartH
            data={MOCK.COHORTS.map((c) => ({
              label: `${TENURE_LABEL[c.tenureGroup]} mois`,
              value: c.predicted * 100,
            }))}
            suffix=" %"
          />
        </Card>
        <Card
          title="Funnel de rétention"
          subtitle="Du risque détecté au client retenu"
        >
          <Funnel data={MOCK.FUNNEL} />
        </Card>
      </div>

      <Card
        title="Comparaison de segments"
        subtitle="High / mid / low value"
      >
        <table className="table">
          <thead>
            <tr>
              <th>Segment</th>
              <th className="right">Clients</th>
              <th className="right">Taux de churn</th>
              <th className="right">ARPU moyen</th>
              <th className="right">Ancienneté moy.</th>
              <th className="right">Score moyen</th>
            </tr>
          </thead>
          <tbody>
            {MOCK.SEGMENTS.map((s) => (
              <tr key={s.segment}>
                <td>
                  <strong>{s.segment}</strong>
                </td>
                <td className="right">{fmtNum(s.count)}</td>
                <td className="right">
                  <Badge
                    tone={
                      s.churnRate > 50
                        ? "high"
                        : s.churnRate > 40
                          ? "med"
                          : "low"
                    }
                  >
                    {fmtPct(s.churnRate)}
                  </Badge>
                </td>
                <td className="right">{s.arpu} €</td>
                <td className="right">{s.tenure} mois</td>
                <td className="right">
                  <ScoreBadge score={s.score} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};
