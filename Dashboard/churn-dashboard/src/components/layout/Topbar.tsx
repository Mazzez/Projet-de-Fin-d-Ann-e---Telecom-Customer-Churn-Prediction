import { Icon } from "@/components/primitives/Icon";

export type Theme = "light" | "dark";

interface TopbarProps {
  theme: Theme;
  setTheme: (t: Theme) => void;
}

export const Topbar = ({ theme, setTheme }: TopbarProps) => (
  <div className="topbar">
    <div className="topbar-search">
      <Icon name="search" size={14} />
      <input placeholder="Rechercher un client, une cohorte…" />
      <span className="kbd">⌘K</span>
    </div>
    <div className="topbar-right">
      <button className="icon-btn" title="Rafraîchir">
        <Icon name="refresh" size={16} />
      </button>
      <button
        className="icon-btn"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        title="Changer de thème"
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
      </button>
      <button className="icon-btn">
        <Icon name="bell" size={16} />
      </button>
      <div className="avatar">CD</div>
    </div>
  </div>
);
