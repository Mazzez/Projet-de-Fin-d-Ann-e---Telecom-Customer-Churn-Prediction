import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "low" | "med" | "high" | "info";

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  dot?: boolean;
}

export const Badge = ({ tone = "neutral", children, dot }: BadgeProps) => (
  <span className={`badge badge-${tone}`}>
    {dot && <span className={`dot dot-${tone}`}></span>}
    {children}
  </span>
);
