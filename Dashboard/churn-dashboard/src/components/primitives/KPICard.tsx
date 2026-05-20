import { fmtDelta } from "@/utils/format";
import { Icon, type IconName } from "./Icon";

type KPITone = "brand" | "high" | "med" | "low";

interface KPICardProps {
  label: string;
  value: string | number;
  unit?: string;
  delta?: number;
  icon: IconName;
  tone?: KPITone;
}

export const KPICard = ({
  label,
  value,
  unit,
  delta,
  icon,
  tone = "brand",
}: KPICardProps) => {
  const positive = delta != null && delta >= 0;
  return (
    <div className="kpi-card">
      <div className="kpi-top">
        <div className="kpi-label">{label}</div>
        <div className={`kpi-icon kpi-icon-${tone}`}>
          <Icon name={icon} size={16} />
        </div>
      </div>
      <div className="kpi-value">
        {value}
        {unit && <span className="kpi-unit">{unit}</span>}
      </div>
      {delta != null && (
        <div className="kpi-delta">
          <span className={positive ? "delta-up" : "delta-down"}>
            {fmtDelta(delta)}
          </span>
          <span className="kpi-vs">vs mois dernier</span>
        </div>
      )}
    </div>
  );
};
