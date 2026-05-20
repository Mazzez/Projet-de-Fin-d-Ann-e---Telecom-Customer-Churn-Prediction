import { fmtScore, scoreTone } from "@/utils/format";

interface GaugeProps {
  value: number;
  size?: number;
  color?: string;
}

export const Gauge = ({ value, size = 140, color }: GaugeProps) => {
  const r = size / 2 - 11;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - value);
  const tone = scoreTone(value);
  const stroke =
    color ||
    (tone === "high"
      ? "var(--risk-high-600)"
      : tone === "med"
        ? "var(--risk-med-600)"
        : "var(--risk-low-600)");
  const numColor =
    tone === "high"
      ? "var(--risk-high-fg)"
      : tone === "med"
        ? "var(--risk-med-fg)"
        : "var(--risk-low-fg)";
  return (
    <div className="gauge-wrap" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ transform: "rotate(-90deg)" }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth="14"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 600ms cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="gauge-num">
        <div className="gauge-v" style={{ color: numColor }}>
          {fmtScore(value)}
        </div>
        <div className="gauge-l">Score</div>
      </div>
    </div>
  );
};
