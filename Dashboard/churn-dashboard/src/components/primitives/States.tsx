// =====================================================================
// États de chargement & d'erreur — wrappers pour les pages/cards
// =====================================================================

import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { Button } from "./Button";
import { ApiError } from "@/api/client";
import { useT } from "@/context/LanguageContext";

interface LoadingProps {
  message?: string;
  inline?: boolean;
  height?: number | string;
}

export const Loading = ({ message, inline = false, height = 200 }: LoadingProps) => {
  const t = useT();
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        padding: inline ? "8px 12px" : 24,
        minHeight: inline ? undefined : height,
        color: "var(--fg-3)",
        fontSize: 13,
      }}
    >
      <span className="spinner" aria-hidden="true" />
      {message ?? t("common.loading")}
    </div>
  );
};

interface ErrorStateProps {
  error: Error | ApiError | null;
  onRetry?: () => void;
  title?: string;
}

export const ErrorState = ({ error, onRetry, title }: ErrorStateProps) => {
  const t = useT();
  if (!error) return null;
  const isConn = error instanceof ApiError && error.status === 0;
  return (
    <div
      role="alert"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: 16,
        background: "var(--risk-high-bg)",
        color: "var(--risk-high-fg)",
        borderRadius: 8,
        fontSize: 13,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
        <Icon name="alert" size={16} />
        {title ?? (isConn ? t("common.backendUnavailable") : t("common.errorLoading"))}
      </div>
      <div style={{ opacity: 0.85, lineHeight: 1.5 }}>
        {error.message}
      </div>
      {onRetry && (
        <div style={{ marginTop: 4 }}>
          <Button size="sm" variant="secondary" icon="refresh" onClick={onRetry}>
            {t("common.retry")}
          </Button>
        </div>
      )}
    </div>
  );
};

interface DataStateProps<T> {
  data: T | null;
  loading: boolean;
  error: Error | ApiError | null;
  onRetry?: () => void;
  loadingMessage?: string;
  height?: number | string;
  children: (data: T) => ReactNode;
}

/** Helper qui rend loading / error / data selon l'état du fetch. */
export function DataState<T>({
  data, loading, error, onRetry, loadingMessage, height, children,
}: DataStateProps<T>) {
  if (loading && data === null) return <Loading message={loadingMessage} height={height} />;
  if (error && data === null) return <ErrorState error={error} onRetry={onRetry} />;
  if (data === null) return null;
  return <>{children(data)}</>;
}

export const EmptyState = ({ message }: { message: string }) => (
  <div
    style={{
      padding: 24,
      textAlign: "center",
      color: "var(--fg-3)",
      fontSize: 13,
    }}
  >
    {message}
  </div>
);
