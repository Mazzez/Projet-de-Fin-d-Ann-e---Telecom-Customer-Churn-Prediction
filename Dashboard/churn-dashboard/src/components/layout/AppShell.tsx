import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

interface AppShellProps {
  children: ReactNode;
}

export const AppShell = ({ children }: AppShellProps) => (
  <div className="app">
    <a href="#main-content" className="skip-link">
      Aller au contenu principal
    </a>
    <Sidebar />
    <div className="main">
      <Topbar />
      <main id="main-content">{children}</main>
    </div>
  </div>
);
