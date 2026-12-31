import { useI18n } from "../lib/i18n";

interface FeaturesPageProps {
  onOpenInstallments: () => void;
  onOpenDebts: () => void;
}

function InstallmentsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 3v3M17 3v3M4.5 9.5h15" />
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M8 14h3M8 17h5" />
    </svg>
  );
}

function DebtIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v18" />
      <path d="M16 7.5c0-1.9-1.8-3.5-4-3.5s-4 1.6-4 3.5S9.8 11 12 11s4 1.6 4 3.5S14.2 18 12 18s-4-1.6-4-3.5" />
    </svg>
  );
}

function SoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function FeaturesPage({ onOpenInstallments, onOpenDebts }: FeaturesPageProps) {
  const { t } = useI18n();

  return (
    <section className="app-section">
      <header className="page-head">
        <div>
          <h1>{t("features.title")}</h1>
          <p>{t("features.subtitle")}</p>
        </div>
      </header>

      <div className="feature-grid" aria-label={t("features.title")}>
        <button type="button" className="feature-card" onClick={onOpenInstallments}>
          <span className="tile-icon feature-card-icon">
            <InstallmentsIcon />
          </span>
          <span className="feature-card-body">
            <span className="tile-title">{t("features.installments.title")}</span>
            <span className="tile-sub">{t("features.installments.subtitle")}</span>
          </span>
          <svg className="feature-card-chevron" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>

        <button type="button" className="feature-card" onClick={onOpenDebts}>
          <span className="tile-icon feature-card-icon">
            <DebtIcon />
          </span>
          <span className="feature-card-body">
            <span className="tile-title">{t("features.debts.title")}</span>
            <span className="tile-sub">{t("features.debts.subtitle")}</span>
          </span>
          <svg className="feature-card-chevron" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>

        <div className="feature-card feature-card--soon" aria-disabled="true">
          <span className="tile-icon feature-card-icon">
            <SoonIcon />
          </span>
          <span className="feature-card-body">
            <span className="tile-title">{t("features.soon.title")}</span>
            <span className="tile-sub">{t("features.soon.subtitle")}</span>
          </span>
        </div>
      </div>

      <p className="form-note">{t("features.soon.note")}</p>
    </section>
  );
}
