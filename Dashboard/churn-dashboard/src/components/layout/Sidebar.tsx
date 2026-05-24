import { NavLink } from "react-router-dom";
import { Icon, type IconName } from "@/components/primitives/Icon";
import { useApi } from "@/hooks/useApi";
import { useT } from "@/context/LanguageContext";
import { getKpis, listCampaigns, getUrgentAlerts } from "@/api/endpoints";
import { fmtNum } from "@/utils/format";
import type { TranslationKey } from "@/i18n/translations";

interface NavItem {
  to: string;
  labelKey: TranslationKey;
  icon: IconName;
  matchPaths?: string[];
}

const PRIMARY_NAV: NavItem[] = [
  { to: "/", labelKey: "sidebar.overview", icon: "layout" },
  {
    to: "/at-risk",
    labelKey: "sidebar.atRisk",
    icon: "users",
    matchPaths: ["/customers/"],
  },
  { to: "/cohorts", labelKey: "sidebar.cohorts", icon: "chart" },
  {
    to: "/campaigns",
    labelKey: "sidebar.campaigns",
    icon: "send",
    matchPaths: ["/campaigns/"],
  },
  { to: "/insights", labelKey: "sidebar.insights", icon: "cpu" },
];

const ACCOUNT_NAV: NavItem[] = [
  { to: "/settings", labelKey: "sidebar.settings", icon: "settings" },
  { to: "/notifications", labelKey: "sidebar.notifications", icon: "bell" },
];

const SidebarBrand = () => (
  <div className="sidebar-brand">
    <div className="sidebar-mark" aria-hidden="true">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        <path d="M5 9h14M5 14h10M5 19h14" />
      </svg>
    </div>
    <div className="sidebar-name">ESSAI</div>
  </div>
);

export const Sidebar = () => {
  const t = useT();
  const { data: kpis } = useApi((signal) => getKpis(signal), []);
  const { data: alerts } = useApi((signal) => getUrgentAlerts(signal), []);
  const { data: campaigns } = useApi(
    (signal) => listCampaigns({ limit: 1 }, signal),
    [],
  );

  const atRiskBadge = kpis ? fmtNum(kpis.predictedChurners30d) : null;
  const notifBadgeCount = (alerts?.length ?? 0) + (campaigns?.total ?? 0);

  return (
    <aside className="sidebar" aria-label={t("sidebar.nav")}>
      <SidebarBrand />
      <nav>
        {PRIMARY_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) => {
              const matched = item.matchPaths?.some((p) =>
                window.location.pathname.startsWith(p),
              );
              return `nav-item${isActive || matched ? " active" : ""}`;
            }}
          >
            <Icon name={item.icon} size={16} />
            {t(item.labelKey)}
            {item.to === "/at-risk" && atRiskBadge && (
              <span
                className="nav-badge"
                aria-label={t("sidebar.atRiskCount", { n: atRiskBadge })}
              >
                {atRiskBadge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-cap">{t("sidebar.account")}</div>
      <nav>
        {ACCOUNT_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            <Icon name={item.icon} size={16} />
            {t(item.labelKey)}
            {item.to === "/notifications" && notifBadgeCount > 0 && (
              <span
                className="nav-badge"
                aria-label={t("sidebar.notifCount", { n: notifBadgeCount })}
              >
                {notifBadgeCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};
