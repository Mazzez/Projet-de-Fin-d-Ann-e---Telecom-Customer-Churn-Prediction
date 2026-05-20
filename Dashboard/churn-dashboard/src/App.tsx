import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import type { PageId } from "@/components/layout/Sidebar";
import type { Theme } from "@/components/layout/Topbar";
import { Icon } from "@/components/primitives/Icon";
import { PageOverview } from "@/pages/PageOverview";
import { PageAtRisk } from "@/pages/PageAtRisk";
import { PageProfile } from "@/pages/PageProfile";
import { PageCohort } from "@/pages/PageCohort";
import { PageInsights } from "@/pages/PageInsights";

const App = () => {
  const [page, setPage] = useState<PageId>("overview");
  const [profileId, setProfileId] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>("light");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const goToProfile = (id: string) => {
    setProfileId(id);
    setPage("profile");
  };
  const goToAtRisk = () => setPage("atrisk");
  const fireToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };
  const onCampaign = (n: number) =>
    fireToast(`Campagne déclenchée pour ${n} client${n > 1 ? "s" : ""}.`);

  const renderPage = () => {
    switch (page) {
      case "overview":
        return <PageOverview goToAtRisk={goToAtRisk} />;
      case "atrisk":
        return <PageAtRisk goToProfile={goToProfile} onCampaign={onCampaign} />;
      case "profile":
        return <PageProfile customerId={profileId} goToAtRisk={goToAtRisk} />;
      case "cohort":
        return <PageCohort />;
      case "insights":
        return <PageInsights />;
    }
  };

  return (
    <>
      <AppShell page={page} setPage={setPage} theme={theme} setTheme={setTheme}>
        {renderPage()}
      </AppShell>
      {toast && (
        <div className="toast">
          <Icon name="check" size={14} />
          {toast}
        </div>
      )}
    </>
  );
};

export default App;
