import {
  ResponsiveContainer,
  LineChart as RLineChart,
  Line,
} from "recharts";

interface SparklineProps<T> {
  data: T[];
  valueField: string;
  color?: string;
  height?: number;
}

export function Sparkline<T>({
  data,
  valueField,
  color = "var(--brand)",
  height = 54,
}: SparklineProps<T>) {
  return (
  <ResponsiveContainer width="100%" height={height}>
    <RLineChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
      <Line
        type="monotone"
        dataKey={valueField}
        stroke={color}
        strokeWidth={2}
        dot={false}
        activeDot={{ r: 3 }}
      />
    </RLineChart>
  </ResponsiveContainer>
  );
}
