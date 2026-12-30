import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { useI18n, LOCALES, setLocale, type Locale, getLocaleMeta } from "../lib/i18n";
import { resetOnboarding } from "../lib/profile";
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
} from "../lib/theme";

const APPEARANCE_MODES: ThemeMode[] = ["auto", "light", "dark"];
type SettingsView = "main" | "language" | "appearance" | "setup";

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg className="settings-chevron" viewBox="0 0 24 24" aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function SubpageHead({ title, onBack }: { title: string; onBack: () => void }) {
  const { t } = useI18n();
  return (
    <header className="page-head page-head--with-back">
      <button type="button" className="icon-btn back-btn" aria-label={t("action.back")} onClick={onBack}>
        <BackIcon />
      </button>
      <div className="page-head-text">
        <h1>{title}</h1>
      </div>
      <div />
    </header>
  );
}

function ThemeOption({ palette, selected, onSelect }: { palette: ThemePalette; selected: boolean; onSelect: () => void }) {
  const { t } = useI18n();
  const swatches = [palette.colors.background, palette.colors.surface, palette.colors.secondary, palette.colors.primary, palette.colors.foreground];
  return (
    <button type="button" className="theme-option" aria-pressed={selected} data-palette={palette.id} onClick={onSelect}>
      <span className="theme-preview" aria-hidden="true">
        {swatches.map((color, index) => (
          <span key={index} className="theme-swatch" style={{ "--sw": color } as CSSProperties} />
        ))}
      </span>
      <span className="theme-text">
        <span className="theme-name-row">
          <span className="theme-name">{palette.name}</span>
          {palette.id === DEFAULT_PALETTE_ID && <span className="theme-default">{t("settings.default")}</span>}
        </span>
        <span className="theme-sub">{palette.colors.primary.toUpperCase()}</span>
      </span>
      <span className="theme-check">{selected && <CheckIcon />}</span>
    </button>
  );
}

export function SettingsPage() {
  const { t, locale, dateLocale } = useI18n();
  const mode = useSyncExternalStore(subscribeTheme, getThemeMode);
  const paletteId = useSyncExternalStore(subscribeTheme, getThemePaletteId);
  const dateLocaleMeta = getLocaleMeta(dateLocale);
  const [view, setView] = useState<SettingsView>("main");
  const [confirmReset, setConfirmReset] = useState(false);

  if (view === "language") {
    return (
      <section className="app-section">
        <SubpageHead title={t("settings.language")} onBack={() => setView("main")} />
        <div className="language-list">
          {LOCALES.map((item) => (
            <button key={item.id} type="button" className="language-option" aria-pressed={locale === item.id} onClick={() => setLocale(item.id as Locale)}>
              <span className="language-text">
                <span className="language-name">{item.nativeLabel}</span>
                <span className="language-meta">
                  {item.label} · {t(item.calendar === "gregorian" ? "settings.calendar.gregorian" : "settings.calendar.solarHijri")}
                </span>
              </span>
              <span className="theme-check">{locale === item.id && <CheckIcon />}</span>
            </button>
          ))}
        </div>
        <p className="form-note">{t("settings.language.note")}</p>
        <div className="detail-card setting-note-card">
          <div className="label">{t("settings.dateFormat")}</div>
          <div className="setting-note-value">
            {dateLocaleMeta.nativeLabel} · {t(dateLocaleMeta.calendar === "gregorian" ? "settings.calendar.gregorian" : "settings.calendar.solarHijri")}
          </div>
          <p className="form-note">{t("settings.dateFormat.locked")}</p>
        </div>
      </section>
    );
  }

  if (view === "appearance") {
    return (
      <section className="app-section">
        <SubpageHead title={t("settings.appearance")} onBack={() => setView("main")} />
        <div className="settings-group">
          <div className="section-label">{t("settings.mode")}</div>
          <div className="menu-list">
            <div className="menu-row">
              <span className="label">{t("settings.mode")}</span>
              <div className="segmented" role="group" aria-label={t("settings.mode")}>
                {APPEARANCE_MODES.map((item) => (
                  <button key={item} type="button" aria-pressed={mode === item} onClick={() => setThemeMode(item)}>
                    {t(item === "auto" ? "settings.mode.auto" : item === "light" ? "settings.mode.light" : "settings.mode.dark")}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="settings-group">
          <div className="section-label">{t("settings.colorThemes")}</div>
          <div className="theme-list">
            {THEME_PALETTES.map((palette) => (
              <ThemeOption key={palette.id} palette={palette} selected={palette.id === paletteId} onSelect={() => setThemePalette(palette.id)} />
            ))}
          </div>
          <p className="form-note">{t("settings.themesNote")}</p>
        </div>
      </section>
    );
  }

  if (view === "setup") {
    return (
      <section className="app-section">
        <SubpageHead title={t("settings.resetSetup")} onBack={() => { setConfirmReset(false); setView("main"); }} />
        <div className="detail-card setting-note-card">
          <div className="label">{t("settings.resetSetup")}</div>
          <p className="form-note">{t("settings.resetSetup.note")}</p>
          {confirmReset ? (
            <div className="row">
              <button type="button" className="btn danger block" onClick={() => resetOnboarding()}>{t("action.confirm")}</button>
              <button type="button" className="btn block" onClick={() => setConfirmReset(false)}>{t("action.cancel")}</button>
            </div>
          ) : (
            <button type="button" className="btn" onClick={() => setConfirmReset(true)}>{t("settings.resetSetup")}</button>
          )}
        </div>
      </section>
    );
  }

  const rows: Array<{ id: SettingsView; title: string; subtitle: string }> = [
    { id: "language", title: t("settings.language"), subtitle: `${getLocaleMeta(locale).nativeLabel} · ${dateLocaleMeta.nativeLabel}` },
    { id: "appearance", title: t("settings.appearance"), subtitle: `${t("settings.mode")}: ${t(mode === "auto" ? "settings.mode.auto" : mode === "light" ? "settings.mode.light" : "settings.mode.dark")}` },
    { id: "setup", title: t("settings.more"), subtitle: t("settings.resetSetup") },
  ];

  return (
    <section className="app-section">
      <header className="page-head">
        <div>
          <h1>{t("settings.title")}</h1>
          <p>{t("settings.subtitle")}</p>
        </div>
      </header>

      <div className="settings-hub">
        {rows.map((row) => (
          <button key={row.id} type="button" className="settings-hub-row" onClick={() => setView(row.id)}>
            <span className="settings-hub-text">
              <span className="tile-title">{row.title}</span>
              <span className="tile-sub">{row.subtitle}</span>
            </span>
            <Chevron />
          </button>
        ))}
      </div>
    </section>
  );
}
