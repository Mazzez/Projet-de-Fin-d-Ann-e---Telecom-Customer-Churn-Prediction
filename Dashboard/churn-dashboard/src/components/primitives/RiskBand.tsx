import { scoreTone } from "@/utils/format";
import { Badge } from "./Badge";

interface RiskBandProps {
  score: number;
}

const LABELS: Record<"high" | "med" | "low", string> = {
  high: "Risque élevé",
  med: "Risque moyen",
  low: "Risque faible",
};

export const RiskBand = ({ score }: RiskBandProps) => {
  const t = scoreTone(score);
  return <Badge tone={t} dot>{LABELS[t]}</Badge>;
};
