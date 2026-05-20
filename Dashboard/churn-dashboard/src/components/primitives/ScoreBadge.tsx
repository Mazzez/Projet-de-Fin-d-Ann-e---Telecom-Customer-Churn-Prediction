import { fmtScore, scoreTone } from "@/utils/format";

interface ScoreBadgeProps {
  score: number;
}

export const ScoreBadge = ({ score }: ScoreBadgeProps) => (
  <span className={`score score-${scoreTone(score)}`}>{fmtScore(score)}</span>
);
