import {
  ResponsiveContainer,
  LineChart as RLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  Tooltip,
} from "recharts";

interface CurveProps<T extends object> {
  data: T[];
  xField: keyof T & string;
  yField: keyof T & string;
  marker?: { x: number; y: number; label: string };
  height?: number;
  color?: string;
}

export const Curve = <T extends object>({
  data,
  xField,
  yField,
  marker,
  height = 240,
  color = "var(--brand)",
}: CurveProps<T>) => (
  <ResponsiveContainer width="100%" height={height}>
    <RLineChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 24 }}>
      <CartesianGrid stroke="var(--border-1)" strokeDasharray="2 4" />
      <XAxis
        dataKey={xField}
        type="number"
        domain={[0, 1]}
        tick={{ fontSize: 9, fill: "var(--fg-3)", fontFamily: "JetBrains Mono" }}
        axisLine={false}
        tickLine={false}
        tickFormatter={(v: number) => v.toFixed(2).replace(".", ",")}
      />
      <YAxis
        type="number"
        domain={[0, 1]}
        tick={{ fontSize: 9, fill: "var(--fg-3)", fontFamily: "JetBrains Mono" }}
        axisLine={false}
        tickLine={false}
        tickFormatter={(v: number) => v.toFixed(2).replace(".", ",")}
        width={40}
      />
      <Tooltip
        contentStyle={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border-1)",
          borderRadius: 8,
          fontSize: 12,
        }}
      />
      <ReferenceLine
        segment={[
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ]}
        stroke="var(--border-2)"
        strokeDasharray="3 3"
      />
      <Line
        type="monotone"
        dataKey={yField}
        stroke={color}
        strokeWidth={2.2}
        dot={false}
      />
      {marker && (
        <ReferenceDot
          x={marker.x}
          y={marker.y}
          r={5}
          fill="var(--risk-high-600)"
          stroke="var(--bg-surface)"
          strokeWidth={2}
          label={{
            value: marker.label,
            position: "top",
            fill: "var(--risk-high-fg)",
            fontSize: 10,
            fontWeight: 600,
          }}
        />
      )}
    </RLineChart>
  </ResponsiveContainer>
);
