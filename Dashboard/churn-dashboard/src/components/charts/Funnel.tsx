import { fmtNum } from "@/utils/format";
import type { FunnelStage } from "@/data/types";

interface FunnelProps {
  data: FunnelStage[];
}

export const Funnel = ({ data }: FunnelProps) => {
  const max = data[0].count;
  return (
    <div className="funnel">
      {data.map((d, i) => {
        const pct = (d.count / max) * 100;
        const w = 30 + pct * 0.7;
        return (
          <div key={i} className="funnel-row">
            <div className="funnel-label">{d.stage}</div>
            <div
              className="funnel-bar"
              style={{ background: d.color, width: `${w}%` }}
            >
              {fmtNum(d.count)}
            </div>
            <div className="funnel-pct">{pct.toFixed(0)} %</div>
          </div>
        );
      })}
    </div>
  );
};
