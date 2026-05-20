import { Fragment } from "react";
import { fmtScore } from "@/utils/format";

interface HeatmapProps<R extends string, C extends string> {
  rows: R[];
  cols: C[];
  getValue: (row: R, col: C) => number;
  formatRow?: (row: R) => string;
  formatCol?: (col: C) => string;
}

const colorFor = (t: number): string => {
  if (t < 0.25) return "#E1EEFB";
  if (t < 0.5) return "#C7DFF6";
  if (t < 0.7) return "#FED7AA";
  if (t < 0.85) return "#FCA5A5";
  return "#DC2626";
};

const fgFor = (t: number): string => (t > 0.7 ? "#fff" : "var(--fg-1)");

export function Heatmap<R extends string, C extends string>({
  rows,
  cols,
  getValue,
  formatRow,
  formatCol,
}: HeatmapProps<R, C>) {
  const allVals = rows.flatMap((r) => cols.map((c) => getValue(r, c)));
  const min = Math.min(...allVals);
  const max = Math.max(...allVals);
  const norm = (v: number) => (max === min ? 0 : (v - min) / (max - min));

  return (
    <div
      className="heatmap"
      style={{
        gridTemplateColumns: `120px repeat(${cols.length}, 1fr)`,
        gap: 4,
      }}
    >
      <div></div>
      {cols.map((c) => (
        <div
          key={c}
          className="heatmap-label"
          style={{
            fontSize: 10,
            padding: "0 4px",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {formatCol ? formatCol(c) : c}
        </div>
      ))}
      {rows.map((r) => (
        <Fragment key={r}>
          <div className="heatmap-label" style={{ alignSelf: "center" }}>
            {formatRow ? formatRow(r) : r}
          </div>
          {cols.map((c) => {
            const v = getValue(r, c);
            const t = norm(v);
            return (
              <div
                key={c}
                className="heatmap-cell"
                style={{ background: colorFor(t), color: fgFor(t) }}
              >
                {fmtScore(v)}
              </div>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}
