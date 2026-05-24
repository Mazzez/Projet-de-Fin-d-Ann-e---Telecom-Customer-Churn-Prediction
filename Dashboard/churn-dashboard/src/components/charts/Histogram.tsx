import { fmtNum, fmtScore } from "@/utils/format";
import type { RiskBin } from "@/api/types";

interface HistogramProps {
  data: RiskBin[];
  threshold?: number;
}

const BAND_COLORS: Record<RiskBin["band"], string> = {
  low: "var(--essai-blue-600)",
  "low-med": "var(--essai-blue-500)",
  med: "var(--risk-med-600)",
  high: "var(--risk-high-600)",
  "very-high": "var(--risk-high-700)",
};

const colorFor = (band: RiskBin["band"]) => BAND_COLORS[band];

export const Histogram = ({ data, threshold = 0.329 }: HistogramProps) => {
  const max = Math.max(...data.map((d) => d.count));
  const threshPct = threshold * 100;
  return (
    <div style={{ position: "relative", paddingTop: 28 }}>
      <div
        style={{
          position: "relative",
          height: 200,
          display: "flex",
          alignItems: "flex-end",
          gap: 16,
          paddingBottom: 8,
          borderBottom: "1px solid var(--border-1)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 1,
            left: `calc(${threshPct}% - 1px)`,
            borderLeft: "2px dashed var(--risk-high-600)",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -22,
              left: "50%",
              transform: "translateX(-50%)",
              background: "var(--risk-high-bg)",
              color: "var(--risk-high-fg)",
              padding: "3px 9px",
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            Seuil {fmtScore(threshold)}
          </div>
        </div>
        {data.map((d, i) => {
          const h = (d.count / max) * 170;
          return (
            <div
              key={i}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: -22,
                  fontSize: 11,
                  color: "var(--fg-2)",
                  fontFamily: "JetBrains Mono",
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {fmtNum(d.count)}
              </div>
              <div
                style={{
                  width: "100%",
                  height: h,
                  background: colorFor(d.band),
                  borderRadius: "6px 6px 0 0",
                  transition: "height 320ms cubic-bezier(0.22,1,0.36,1)",
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 16, paddingTop: 10 }}>
        {data.map((d, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              fontSize: 11,
              color: "var(--fg-3)",
              textAlign: "center",
              fontFamily: "JetBrains Mono",
              fontWeight: 500,
            }}
          >
            {d.range}
          </div>
        ))}
      </div>
    </div>
  );
};
