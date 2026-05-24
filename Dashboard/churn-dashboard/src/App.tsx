import { useEffect, useRef, useState } from "react";
import {
  BrowserRouter, Navigate, Route, Routes, useLocation,
} from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { Icon } from "@/components/primitives/Icon";
import { ThemeProvider } from "@/context/ThemeContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { PageOverview } from "@/pages/PageOverview";
import { PageAtRisk } from "@/pages/PageAtRisk";
import { PageProfile } from "@/pages/PageProfile";
import { PageCohort } from "@/pages/PageCohort";
import { PageInsights } from "@/pages/PageInsights";
import { PageSettings } from "@/pages/PageSettings";
import { PageNotifications } from "@/pages/PageNotifications";
import { PageCampaignDetail } from "@/pages/PageCampaignDetail";
import { PageCampaignAnalytics } from "@/pages/PageCampaignAnalytics";

// ----------------------------------------------------------------
// Toast système (avec cleanup propre du timer)
// ----------------------------------------------------------------
interface ToastApi {
  show: (message: string) => void;
}

let toastApi: ToastApi | null = null;

export const toast = (message: string) => {
  toastApi?.show(message);
};

const Toaster = () => {
  const [msg, setMsg] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    toastApi = {
      show: (message) => {
        if (timerRef.current) {
          window.clearTimeout(timerRef.current);
        }
        setMsg(message);
        timerRef.current = window.setTimeout(() => setMsg(null), 2400);
      },
    };
    return () => {
      toastApi = null;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!msg) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <Icon name="check" size={14} />
      {msg}
    </div>
  );
};

// ----------------------------------------------------------------
// Focus management : sur changement de route, focus le H1 de la page
// ----------------------------------------------------------------
const FocusOnRouteChange = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const main = document.querySelector<HTMLElement>(".main");
    if (main) main.scrollTop = 0;
    const h1 = document.querySelector<HTMLElement>(".page-title");
    if (h1) {
      h1.setAttribute("tabindex", "-1");
      h1.focus({ preventScroll: true });
    }
  }, [pathname]);
  return null;
};

// ----------------------------------------------------------------
// Routes
// ----------------------------------------------------------------
const RoutedApp = () => (
  <AppShell>
    <FocusOnRouteChange />
    <Routes>
      <Route path="/" element={<PageOverview />} />
      <Route path="/at-risk" element={<PageAtRisk />} />
      <Route path="/customers/:id" element={<PageProfile />} />
      <Route path="/cohorts" element={<PageCohort />} />
      <Route path="/insights" element={<PageInsights />} />
      <Route path="/campaigns" element={<PageCampaignAnalytics />} />
      <Route path="/campaigns/:id" element={<PageCampaignDetail />} />
      <Route path="/settings" element={<PageSettings />} />
      <Route path="/notifications" element={<PageNotifications />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </AppShell>
);

const App = () => (
  <ThemeProvider>
    <LanguageProvider>
      <BrowserRouter>
        <RoutedApp />
        <Toaster />
      </BrowserRouter>
    </LanguageProvider>
  </ThemeProvider>
);

export default App;
