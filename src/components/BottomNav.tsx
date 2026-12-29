import { useI18n } from "../lib/i18n";

export type NavTab = "settings" | "features" | "profile";

interface BottomNavProps {
  active: NavTab;
  onSelect: (tab: NavTab) => void;
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 17h16" />
      <circle cx="9" cy="7" r="2.2" />
      <circle cx="15" cy="17" r="2.2" />
    </svg>
  );
}

function FeaturesIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20.5c0-3.7 3.2-6 7.5-6s7.5 2.3 7.5 6" />
    </svg>
  );
}

export function BottomNav({ active, onSelect }: BottomNavProps) {
  const { t } = useI18n();
  return (
    <nav className="bottom-nav" aria-label={t("nav.aria")}>
      <button
        type="button"
        className="bottom-nav-item"
        aria-current={active === "settings" ? "page" : undefined}
        onClick={() => onSelect("settings")}
      >
        <SettingsIcon />
        <span>{t("nav.settings")}</span>
      </button>

      <button
        type="button"
        className="bottom-nav-center"
        aria-current={active === "features" ? "page" : undefined}
        onClick={() => onSelect("features")}
      >
        <span className="bottom-nav-center-icon">
          <FeaturesIcon />
        </span>
        <span>{t("nav.features")}</span>
      </button>

      <button
        type="button"
        className="bottom-nav-item"
        aria-current={active === "profile" ? "page" : undefined}
        onClick={() => onSelect("profile")}
      >
        <ProfileIcon />
        <span>{t("nav.profile")}</span>
      </button>
    </nav>
  );
}
