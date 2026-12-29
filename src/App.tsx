import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { AddInstallmentSheet } from "./components/AddInstallmentSheet";
import { BottomNav, type NavTab } from "./components/BottomNav";
import { FeaturesPage } from "./components/FeaturesPage";
import { InstallmentsPage } from "./components/InstallmentsPage";
import { OnboardingPage } from "./components/OnboardingPage";
import { ProfilePage } from "./components/ProfilePage";
import { SettingsPage } from "./components/SettingsPage";
import {
  localStore,
  type CreateInstallmentInput,
  type InstallmentPlan,
} from "./lib/db";
import { useI18n } from "./lib/i18n";
import { getProfileState, subscribeProfile } from "./lib/profile";

type Feature = "installments" | null;

function App() {
  const { t } = useI18n();
  const profile = useSyncExternalStore(subscribeProfile, getProfileState);
  const [tab, setTab] = useState<NavTab>("features");
  const [feature, setFeature] = useState<Feature>(null);
  const [plans, setPlans] = useState<InstallmentPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPlans(await localStore.listInstallments());
    } catch (cause) {
      setError(String(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  async function handleCreate(input: CreateInstallmentInput) {
    const created = await localStore.createInstallment(input);
    setPlans((current) => [created, ...current]);
  }

  async function handleMarkPaid(entryId: string) {
    const updated = await localStore.markInstallmentPaid(entryId);
    setPlans((current) =>
      current.map((plan) => (plan.id === updated.id ? updated : plan)),
    );
  }

  async function handleDelete(planId: string) {
    await localStore.deleteInstallment(planId);
    setPlans((current) => current.filter((plan) => plan.id !== planId));
  }

  function handleNavSelect(next: NavTab) {
    setTab(next);
    setFeature(null);
  }

  function openInstallments() {
    setTab("features");
    setFeature("installments");
  }

  if (!profile.onboardingComplete) {
    return <OnboardingPage />;
  }

  let content: ReactNode;
  if (tab === "settings") {
    content = <SettingsPage />;
  } else if (tab === "profile") {
    content = <ProfilePage />;
  } else if (feature === "installments") {
    content = (
      <InstallmentsPage
        plans={plans}
        loading={loading}
        error={error}
        onAdd={() => setSheetOpen(true)}
        onMarkPaid={handleMarkPaid}
        onDelete={handleDelete}
        onBack={() => setFeature(null)}
      />
    );
  } else {
    content = <FeaturesPage onOpenInstallments={openInstallments} />;
  }

  return (
    <div className="app-root">
      <div className="app-shell">
        <div className="app-status">
          <span className={`status-dot${online ? "" : " offline"}`} />
          <span className="status-text">{t("app.name")}</span>
          <span className="status-meta">
            {online ? t("app.status.local") : t("app.status.offline")}
          </span>
        </div>

        <main className="app-main">{content}</main>
      </div>

      <BottomNav active={tab} onSelect={handleNavSelect} />

      <AddInstallmentSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
}

export default App;
