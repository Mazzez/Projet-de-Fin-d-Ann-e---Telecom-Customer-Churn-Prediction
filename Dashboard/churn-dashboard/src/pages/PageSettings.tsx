import { useState } from "react";
import { Card } from "@/components/primitives/Card";
import { Button } from "@/components/primitives/Button";
import { Icon } from "@/components/primitives/Icon";
import { DataState } from "@/components/primitives/States";
import { useApi } from "@/hooks/useApi";
import { useTheme } from "@/context/ThemeContext";
import { useLanguage, useT } from "@/context/LanguageContext";
import { getHealth, getModelMetrics } from "@/api/endpoints";
import { API_BASE } from "@/api/client";
import { LANGUAGES, type Language } from "@/i18n/translations";
import { fmtNum, fmtScore } from "@/utils/format";
import { toast } from "@/App";

const DASHBOARD_VERSION = "1.0.0";

export const PageSettings = () => {
  const { theme, setTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const t = useT();
  const healthQ = useApi((s) => getHealth(s), []);
  const metricsQ = useApi((s) => getModelMetrics(s), []);
  const [browserNotif, setBrowserNotif] = useState(
    typeof Notification !== "undefined" && Notification.permission === "granted",
  );

  const requestBrowserNotif = async () => {
    if (typeof Notification === "undefined") {
      toast(t("settings.notif.unsupported"));
      return;
    }
    const perm = await Notification.requestPermission();
    setBrowserNotif(perm === "granted");
    toast(perm === "granted" ? t("settings.notif.granted") : t("settings.notif.denied"));
  };

  const clearLocalCache = () => {
    const themeBackup = localStorage.getItem("essai-churn-theme");
    const langBackup = localStorage.getItem("essai-churn-lang");
    localStorage.clear();
    if (themeBackup) localStorage.setItem("essai-churn-theme", themeBackup);
    if (langBackup) localStorage.setItem("essai-churn-lang", langBackup);
    toast(t("settings.backend.cacheCleared"));
  };

  const onLanguageChange = (code: Language) => {
    setLang(code);
    const label = LANGUAGES.find((l) => l.code === code)?.label ?? code;
    // afficher dans la nouvelle langue
    setTimeout(() => toast(t("settings.appearance.languageToast", { label })), 0);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{t("settings.title")}</h1>
          <div className="page-sub">{t("settings.subtitle")}</div>
        </div>
      </div>

      {/* ------------------------------------------------------------- Modèle */}
      <Card
        title={t("settings.model.title")}
        subtitle={t("settings.model.subtitle")}
        className="mb-4"
      >
        <DataState
          data={metricsQ.data}
          loading={metricsQ.loading}
          error={metricsQ.error}
          onRetry={metricsQ.refetch}
        >
          {(m) => (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 20,
              }}
            >
              <SettingRow
                label={t("settings.model.architecture")}
                value="Stacking 5 bases (LGB + XGB + GB + RF + CatBoost) + meta-LR"
              />
              <SettingRow
                label={t("settings.model.threshold")}
                value={t("settings.model.thresholdValue", { value: fmtScore(m.optimalThreshold) })}
              />
              <SettingRow
                label={t("settings.model.trainedAt")}
                value={m.lastTrainedAt}
              />
              <SettingRow
                label={t("settings.model.evaluatedOn")}
                value={t("settings.model.evaluatedOnValue", { n: fmtNum(m.nTestSamples) })}
              />
              <SettingRow label={t("settings.model.rocAuc")} value={m.rocAuc.toFixed(4).replace(".", ",")} />
              <SettingRow label={t("settings.model.recall")} value={m.recall.toFixed(4).replace(".", ",")} />
            </div>
          )}
        </DataState>
        <div style={{ marginTop: 16, fontSize: 12, color: "var(--fg-3)" }}>
          <Icon name="info" size={12} /> {t("settings.model.note")}
        </div>
      </Card>

      {/* ---------------------------------------------------------- Apparence */}
      <Card title={t("settings.appearance.title")} subtitle={t("settings.appearance.subtitle")} className="mb-4">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <div className="stat-label" style={{ marginBottom: 8 }}>
              {t("settings.appearance.theme")}
            </div>
            <div role="radiogroup" aria-label={t("settings.appearance.themeAria")} style={{ display: "flex", gap: 8 }}>
              <ThemeOption
                label={t("settings.appearance.themeLight")}
                icon="sun"
                active={theme === "light"}
                onClick={() => setTheme("light")}
              />
              <ThemeOption
                label={t("settings.appearance.themeDark")}
                icon="moon"
                active={theme === "dark"}
                onClick={() => setTheme("dark")}
              />
            </div>
          </div>
          <div>
            <div className="stat-label" style={{ marginBottom: 8 }}>
              {t("settings.appearance.language")}
            </div>
            <select
              className="input"
              value={lang}
              onChange={(e) => onLanguageChange(e.target.value as Language)}
              style={{ maxWidth: 240 }}
              aria-label={t("settings.appearance.language")}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------------------ Notifs */}
      <Card title={t("settings.notif.title")} subtitle={t("settings.notif.subtitle")} className="mb-4">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, color: "var(--fg-1)" }}>
              {t("settings.notif.label")}
            </div>
            <div style={{ fontSize: 12, color: "var(--fg-3)", marginTop: 4 }}>
              {t("settings.notif.desc")}
            </div>
          </div>
          <div>
            {browserNotif ? (
              <Button variant="secondary" icon="check" disabled>
                {t("settings.notif.enabled")}
              </Button>
            ) : (
              <Button variant="primary" icon="bell" onClick={requestBrowserNotif}>
                {t("settings.notif.enable")}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* ----------------------------------------------------------- Backend */}
      <Card
        title={t("settings.backend.title")}
        subtitle={t("settings.backend.subtitle")}
        className="mb-4"
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 20,
          }}
        >
          <SettingRow label={t("settings.backend.url")} value={API_BASE} mono />
          <SettingRow
            label={t("settings.backend.status")}
            value={
              healthQ.loading
                ? t("settings.backend.statusChecking")
                : healthQ.error
                  ? t("settings.backend.statusDown")
                  : healthQ.data?.status ?? "?"
            }
            tone={healthQ.error ? "high" : healthQ.data ? "low" : "med"}
          />
          <SettingRow
            label={t("settings.backend.cacheLoadedAt")}
            value={
              healthQ.data?.cacheLoadedAt
                ? new Date(healthQ.data.cacheLoadedAt).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB")
                : "—"
            }
          />
          <SettingRow
            label={t("settings.backend.dashboardVersion")}
            value={DASHBOARD_VERSION}
          />
        </div>
        <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
          <Button variant="secondary" icon="refresh" onClick={() => healthQ.refetch()}>
            {t("settings.backend.testConnection")}
          </Button>
          <Button variant="ghost" onClick={clearLocalCache}>
            {t("settings.backend.clearCache")}
          </Button>
        </div>
      </Card>

      {/* ------------------------------------------------------------ Compte */}
      <Card title={t("settings.account.title")} subtitle={t("settings.account.subtitle")}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 20,
          }}
        >
          <SettingRow label={t("settings.account.id")} value="CD-demo" mono />
          <SettingRow label={t("settings.account.role")} value={t("settings.account.roleValue")} />
          <SettingRow label={t("settings.account.org")} value="ESSAI · Atelier Statistique" />
          <SettingRow label={t("settings.account.session")} value={t("settings.account.sessionValue")} />
        </div>
        <div style={{ marginTop: 16, fontSize: 11, color: "var(--fg-3)" }}>
          {t("settings.account.authNote")}
        </div>
      </Card>
    </div>
  );
};

// ----------------------------------------------------------------
// Sous-composants
// ----------------------------------------------------------------
interface SettingRowProps {
  label: string;
  value: string;
  mono?: boolean;
  tone?: "low" | "med" | "high";
}

const SettingRow = ({ label, value, mono, tone }: SettingRowProps) => {
  const color =
    tone === "high" ? "var(--risk-high-fg)" :
    tone === "med" ? "var(--risk-med-fg)" :
    tone === "low" ? "var(--risk-low-fg)" :
    "var(--fg-1)";
  return (
    <div>
      <div className="stat-label">{label}</div>
      <div
        className="stat-val"
        style={{
          fontSize: 14,
          marginTop: 4,
          color,
          fontFamily: mono ? "JetBrains Mono" : undefined,
          wordBreak: "break-all",
        }}
      >
        {value}
      </div>
    </div>
  );
};

interface ThemeOptionProps {
  label: string;
  icon: "sun" | "moon";
  active: boolean;
  onClick: () => void;
}

const ThemeOption = ({ label, icon, active, onClick }: ThemeOptionProps) => (
  <button
    type="button"
    role="radio"
    aria-checked={active}
    onClick={onClick}
    style={{
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: "10px 16px",
      borderRadius: 8,
      border: `1px solid ${active ? "var(--essai-blue-500)" : "var(--border-1)"}`,
      background: active ? "var(--essai-blue-50, var(--bg-muted))" : "var(--bg-surface)",
      color: active ? "var(--essai-blue-700)" : "var(--fg-1)",
      cursor: "pointer",
      fontSize: 13,
      fontWeight: active ? 600 : 500,
      transition: "border-color 120ms, background 120ms",
    }}
  >
    <Icon name={icon} size={14} />
    {label}
  </button>
);
