import { useI18n } from "../lib/i18n";

export function ProfilePage() {
  const { t } = useI18n();

  return (
    <section className="app-section">
      <header className="page-head">
        <div>
          <h1>{t("profile.title")}</h1>
          <p>{t("profile.subtitle")}</p>
        </div>
      </header>

      <div className="detail-card profile-card">
        <div className="profile-avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="3.8" />
            <path d="M4.5 20.5c0-3.7 3.2-6 7.5-6s7.5 2.3 7.5 6" />
          </svg>
        </div>
        <p className="empty-title">{t("profile.soon.title")}</p>
        <p className="form-note">{t("profile.soon.body")}</p>
        <span className="profile-badge">{t("profile.local")}</span>
      </div>
    </section>
  );
}
