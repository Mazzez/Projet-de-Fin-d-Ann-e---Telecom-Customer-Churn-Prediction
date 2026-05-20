import {
  ResponsiveContainer,
  LineChart as RLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Area,
} from "recharts";

interface LineChartProps<T> {
  data: T[];
  yField?: string;
  xField?: string;
  height?: number;
  color?: string;
  yUnit?: string;
}

export function LineChart<T>({
  data,
  yField = "rate",
  xField = "month",
  height = 220,
  color = "var(--brand)",
  yUnit = "%",
}: LineChartProps<T>) {
  return (
  <ResponsiveContainer width="100%" height={height}>
    <RLineChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 4 }}>
      <defs>
        <linearGradient id="line-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.18} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <CartesianGrid stroke="var(--border-1)" strokeDasharray="2 4" vertical={false} />
      <XAxis
        dataKey={xField}
        tick={{ fontSize: 10, fill: "var(--fg-3)", fontFamily: "Inter" }}
        axisLine={false}
        tickLine={false}
      />
      <YAxis
        tick={{ fontSize: 10, fill: "var(--fg-3)", fontFamily: "JetBrains Mono" }}
        axisLine={false}
        tickLine={false}
        tickFormatter={(v: number) => `${v.toFixed(1).replace(".", ",")}${yUnit}`}
        width={48}
      />
      <Tooltip
        contentStyle={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border-1)",
          borderRadius: 8,
          fontSize: 12,
        }}
        formatter={(v: number) => `${v.toFixed(2).replace(".", ",")}${yUnit}`}
      />
      <Area
        type="monotone"
        dataKey={yField}
        stroke="none"
        fill="url(#line-grad)"
      />
      <Line
        type="monotone"
        dataKey={yField}
        stroke={color}
        strokeWidth={2}
        dot={{ r: 3, fill: color, stroke: "var(--bg-surface)", strokeWidth: 2 }}
        activeDot={{ r: 5 }}
      />
    </RLineChart>
  </ResponsiveContainer>
  );
}
