import type { ReactNode } from "react";

interface CardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  padding?: boolean;
  className?: string;
}

export const Card = ({
  title,
  subtitle,
  action,
  children,
  padding = true,
  className = "",
}: CardProps) => (
  <div className={`card ${className}`}>
    {(title || action) && (
      <div className="card-head">
        <div>
          {title && <div className="card-title">{title}</div>}
          {subtitle && <div className="card-sub">{subtitle}</div>}
        </div>
        {action}
      </div>
    )}
    <div className={padding ? "card-body" : "card-body card-body-flush"}>
      {children}
    </div>
  </div>
);
