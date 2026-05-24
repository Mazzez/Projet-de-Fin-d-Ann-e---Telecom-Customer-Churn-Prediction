import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Icon } from "@/components/primitives/Icon";
import { useApi } from "@/hooks/useApi";
import { useDebounce } from "@/hooks/useDebounce";
import { useTheme } from "@/context/ThemeContext";
import { useT, useLanguage } from "@/context/LanguageContext";
import { listCustomers } from "@/api/endpoints";

export const Topbar = () => {
  const [search, setSearch] = useState("");
  const [focused, setFocused] = useState(false);
  const debouncedSearch = useDebounce(search, 250);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const t = useT();
  const { lang } = useLanguage();
  const themeModeLabel = theme === "dark"
    ? (lang === "fr" ? "clair" : "light")
    : (lang === "fr" ? "sombre" : "dark");

  const { data: results } = useApi(
    (signal) =>
      debouncedSearch
        ? listCustomers({ search: debouncedSearch, limit: 5 }, signal)
        : Promise.resolve({ items: [], total: 0, limit: 0, offset: 0 }),
    [debouncedSearch],
  );

  // ⌘K to focus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.getElementById("topbar-search-input")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showDropdown = focused && debouncedSearch.length > 0 && (results?.items.length ?? 0) > 0;

  return (
    <header className="topbar">
      <div className="topbar-search" style={{ position: "relative" }}>
        <Icon name="search" size={14} />
        <input
          id="topbar-search-input"
          placeholder={t("topbar.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          aria-label={t("topbar.searchAria")}
        />
        <span className="kbd" aria-hidden="true">⌘K</span>
        {showDropdown && (
          <div
            role="listbox"
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              marginTop: 4,
              background: "var(--bg-surface)",
              border: "1px solid var(--border-1)",
              borderRadius: 8,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              zIndex: 100,
              overflow: "hidden",
            }}
          >
            {results!.items.map((c) => (
              <button
                key={c.customerId}
                role="option"
                aria-selected="false"
                type="button"
                className="search-result"
                onMouseDown={(e) => {
                  e.preventDefault();
                  navigate(`/customers/${c.customerId}`);
                  setSearch("");
                }}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  width: "100%",
                  padding: "8px 12px",
                  background: "transparent",
                  border: 0,
                  cursor: "pointer",
                  fontSize: 13,
                  color: "var(--fg-1)",
                  borderBottom: "1px solid var(--border-2)",
                  textAlign: "left",
                }}
              >
                <span style={{ fontFamily: "JetBrains Mono", fontSize: 12 }}>
                  {c.customerId}
                </span>
                <span style={{ color: "var(--fg-3)", fontSize: 11 }}>
                  {t("topbar.score")} {c.churnProbability.toFixed(2).replace(".", ",")}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="topbar-right">
        <button
          className="icon-btn"
          type="button"
          aria-label={t("common.refreshData")}
          title={t("common.refresh")}
          onClick={() => window.location.reload()}
        >
          <Icon name="refresh" size={16} />
        </button>
        <button
          className="icon-btn"
          type="button"
          aria-label={t("topbar.themeSwitch", { mode: themeModeLabel })}
          onClick={toggleTheme}
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
        </button>
        <button
          className="icon-btn"
          type="button"
          aria-label={t("common.notifications")}
          onClick={() => navigate("/notifications")}
        >
          <Icon name="bell" size={16} />
        </button>
        <div className="avatar" aria-label={t("common.userAccount")}>CD</div>
      </div>
    </header>
  );
};
