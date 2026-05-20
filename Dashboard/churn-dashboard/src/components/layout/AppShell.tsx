import type { ReactNode } from "react";
import { Sidebar, type PageId } from "./Sidebar";
import { Topbar, type Theme } from "./Topbar";

interface AppShellProps {
  page: PageId;
  setPage: (p: PageId) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  children: ReactNode;
}

export const AppShell = ({
  page,
  setPage,
  theme,
  setTheme,
  children,
}: AppShellProps) => (
  <div className="app">
    <Sidebar page={page} setPage={setPage} />
    <div className="main">
      <Topbar theme={theme} setTheme={setTheme} />
      {children}
    </div>
  </div>
);
