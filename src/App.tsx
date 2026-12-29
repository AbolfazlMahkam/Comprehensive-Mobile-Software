import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { AddInstallmentSheet } from "./components/AddInstallmentSheet";
import { InstallmentsPage } from "./components/InstallmentsPage";
import {
  localStore,
  type CreateInstallmentInput,
  type InstallmentPlan,
} from "./lib/db";
import {
  DEFAULT_PALETTE_ID,
  THEME_PALETTES,
  getThemeMode,
  getThemePaletteId,
  setThemeMode,
  setThemePalette,
  subscribeTheme,
  type ThemeMode,
  type ThemePalette,
} from "./lib/theme";

type Tab = "installments" | "appearance";

const APPEARANCE_MODES: { mode: ThemeMode; label: string }[] = [
  { mode: "auto", label: "Auto" },
  { mode: "light", label: "Light" },
  { mode: "dark", label: "Dark" },
];

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

function ThemeOption({
  palette,
  selected,
  onSelect,
}: {
  palette: ThemePalette;
  selected: boolean;
  onSelect: () => void;
}) {
  const swatches = [
    palette.colors.background,
    palette.colors.surface,
    palette.colors.secondary,
    palette.colors.primary,
    palette.colors.foreground,
  ];

  return (
    <button
      type="button"
      className="theme-option"
      aria-pressed={selected}
      data-palette={palette.id}
      onClick={onSelect}
    >
      <span className="theme-preview" aria-hidden="true">
        {swatches.map((color, index) => (
          <span
            key={index}
            className="theme-swatch"
            style={{ "--sw": color } as CSSProperties}
          />
        ))}
      </span>
      <span className="theme-text">
        <span className="theme-name-row">
          <span className="theme-name">{palette.name}</span>
          {palette.id === DEFAULT_PALETTE_ID && (
            <span className="theme-default">Default</span>
          )}
        </span>
        <span className="theme-sub">{palette.colors.primary.toUpperCase()}</span>
      </span>
      <span className="theme-check">{selected && <CheckIcon />}</span>
    </button>
  );
}

function AppearancePage({
  mode,
  paletteId,
  onModeChange,
  onPaletteChange,
}: {
  mode: ThemeMode;
  paletteId: string;
  onModeChange: (value: ThemeMode) => void;
  onPaletteChange: (id: string) => void;
}) {
  return (
    <section className="app-section">
      <header className="page-head">
        <div>
          <h1>Appearance</h1>
          <p>Choose how the glass surfaces look.</p>
        </div>
      </header>

      <section className="settings-group">
        <div className="section-label">Theme mode</div>
        <div className="menu-list">
          <div className="menu-row">
            <span className="label">Appearance</span>
            <div className="segmented" role="group" aria-label="Theme mode">
              {APPEARANCE_MODES.map((item) => (
                <button
                  key={item.mode}
                  type="button"
                  aria-pressed={mode === item.mode}
                  onClick={() => onModeChange(item.mode)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="settings-group">
        <div className="section-label">Color themes</div>
        <div className="theme-list">
          {THEME_PALETTES.map((palette) => (
            <ThemeOption
              key={palette.id}
              palette={palette}
              selected={palette.id === paletteId}
              onSelect={() => onPaletteChange(palette.id)}
            />
          ))}
        </div>
        <p className="form-note">
          Color themes apply across the whole interface. Selecting a theme keeps
          dark mode active; use Appearance above for Auto or Light.
        </p>
      </section>
    </section>
  );
}

function App() {
  const mode = useSyncExternalStore(subscribeTheme, getThemeMode);
  const paletteId = useSyncExternalStore(subscribeTheme, getThemePaletteId);
  const [tab, setTab] = useState<Tab>("installments");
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

  return (
    <main className="app-shell">
      <div className="app-status">
        <span className={`status-dot${online ? "" : " offline"}`} />
        <span className="status-text">mah</span>
        <span className="status-meta">
          {online ? "Local-first" : "Offline · local-first"}
        </span>
      </div>

      <nav className="tabs" role="tablist" aria-label="Sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "installments"}
          onClick={() => setTab("installments")}
        >
          Installments
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "appearance"}
          onClick={() => setTab("appearance")}
        >
          Appearance
        </button>
      </nav>

      {tab === "installments" ? (
        <InstallmentsPage
          plans={plans}
          loading={loading}
          error={error}
          onAdd={() => setSheetOpen(true)}
          onMarkPaid={handleMarkPaid}
          onDelete={handleDelete}
        />
      ) : (
        <AppearancePage
          mode={mode}
          paletteId={paletteId}
          onModeChange={setThemeMode}
          onPaletteChange={setThemePalette}
        />
      )}

      <AddInstallmentSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onCreate={handleCreate}
      />
    </main>
  );
}

export default App;
