import { fmtNum } from "@/utils/format";

interface BarChartHProps {
  data: Array<{ label: string; value: number }>;
  suffix?: string;
  color?: string;
}

export const BarChartH = ({
  data,
  suffix = "",
  color = "var(--brand)",
}: BarChartHProps) => {
  const max = Math.max(...data.map((d) => d.value));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {data.map((d, i) => (
        <div
          key={i}
          style={{ display: "flex", alignItems: "center", gap: 12 }}
        >
          <div
            style={{
              width: 200,
              fontSize: 12,
              color: "var(--fg-2)",
              textAlign: "right",
              fontWeight: 500,
            }}
          >
            {d.label}
          </div>
          <div
            style={{
              flex: 1,
              height: 22,
              background: "var(--bg-muted)",
              borderRadius: 6,
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${(d.value / max) * 100}%`,
                background: color,
                borderRadius: 6,
                transition: "width 320ms cubic-bezier(0.22,1,0.36,1)",
              }}
            />
          </div>
          <div
            style={{
              width: 70,
              textAlign: "right",
              fontSize: 12,
              fontFamily: "JetBrains Mono",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
              color: "var(--fg-1)",
            }}
          >
            {typeof d.value === "number" && d.value < 1
              ? d.value.toFixed(3).replace(".", ",")
              : fmtNum(d.value)}
            {suffix}
          </div>
        </div>
      ))}
    </div>
  );
};
