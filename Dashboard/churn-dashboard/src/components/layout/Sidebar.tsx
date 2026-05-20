import { Icon, type IconName } from "@/components/primitives/Icon";

export type PageId = "overview" | "atrisk" | "profile" | "cohort" | "insights";

interface NavItem {
  id: PageId;
  label: string;
  icon: IconName;
  badge?: string;
}

const NAV: NavItem[] = [
  { id: "overview", label: "Vue d'ensemble",   icon: "layout" },
  { id: "atrisk",   label: "Clients à risque", icon: "users", badge: "8 472" },
  { id: "cohort",   label: "Cohortes",          icon: "chart" },
  { id: "insights", label: "Insights modèle",   icon: "cpu" },
];

interface SidebarProps {
  page: PageId;
  setPage: (p: PageId) => void;
}

const SidebarBrand = () => (
  <div className="sidebar-brand">
    <div className="sidebar-mark">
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

export const Sidebar = ({ page, setPage }: SidebarProps) => (
  <aside className="sidebar">
    <SidebarBrand />
    {NAV.map((item) => (
      <button
        key={item.id}
        className={`nav-item ${
          page === item.id || (item.id === "atrisk" && page === "profile")
            ? "active"
            : ""
        }`}
        onClick={() => setPage(item.id)}
      >
        <Icon name={item.icon} size={16} />
        {item.label}
        {item.badge && <span className="nav-badge">{item.badge}</span>}
      </button>
    ))}
    <div className="sidebar-cap">Compte</div>
    <button className="nav-item">
      <Icon name="settings" size={16} />
      Paramètres
    </button>
    <button className="nav-item">
      <Icon name="bell" size={16} />
      Notifications
    </button>
  </aside>
);
