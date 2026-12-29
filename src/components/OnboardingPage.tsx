import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { LOCALES, setLocale, useI18n, type Locale } from "../lib/i18n";
import { completeOnboarding } from "../lib/profile";

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

async function readAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });

  // Downscale large images to keep localStorage reasonable on mobile.
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onerror = () => reject(new Error("Failed to load image"));
    image.onload = () => resolve(image);
    image.src = dataUrl;
  });
  const max = 256;
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function OnboardingPage() {
  const { t, locale } = useI18n();
  const [selectedLocale, setSelectedLocale] = useState<Locale>(locale);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function pickLocale(next: Locale) {
    setSelectedLocale(next);
    setLocale(next);
  }

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setAvatarDataUrl(await readAvatarFile(file));
    } catch {
      // Ignore unreadable file; user can retry.
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const name = username.trim();
    if (!name) {
      setError(t("onboarding.error.username"));
      return;
    }
    if (!password) {
      setError(t("onboarding.error.password"));
      return;
    }
    setError(null);
    setLocale(selectedLocale);
    completeOnboarding({
      dateLocale: selectedLocale,
      username: name,
      password,
      avatarDataUrl,
    });
  }

  return (
    <div className="app-root">
      <div className="app-shell">
        <main className="app-main onboarding-main">
          <section className="app-section">
            <header className="page-head">
              <div>
                <p className="eyebrow">{t("app.name")}</p>
                <h1>{t("onboarding.title")}</h1>
                <p>{t("onboarding.subtitle")}</p>
              </div>
            </header>

            <form className="form" onSubmit={handleSubmit}>
              <section className="settings-group">
                <div className="section-label">{t("onboarding.language.title")}</div>
                <div className="language-list">
                  {LOCALES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="language-option"
                      aria-pressed={selectedLocale === item.id}
                      onClick={() => pickLocale(item.id)}
                    >
                      <span className="language-text">
                        <span className="language-name">{item.nativeLabel}</span>
                        <span className="language-meta">
                          {item.label} · {t(item.calendar === "gregorian" ? "settings.calendar.gregorian" : "settings.calendar.solarHijri")}
                        </span>
                      </span>
                      <span className="theme-check">
                        {selectedLocale === item.id && <CheckIcon />}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="form-note">{t("onboarding.language.note")}</p>
              </section>

              <section className="settings-group">
                <div className="section-label">{t("onboarding.account.title")}</div>

                <div className="avatar-picker">
                  <div className="avatar-picker-preview" aria-hidden="true">
                    {avatarDataUrl ? (
                      <img src={avatarDataUrl} alt="" className="avatar-image" />
                    ) : (
                      <svg viewBox="0 0 24 24">
                        <circle cx="12" cy="8" r="3.8" />
                        <path d="M4.5 20.5c0-3.7 3.2-6 7.5-6s7.5 2.3 7.5 6" />
                      </svg>
                    )}
                  </div>
                  <div className="avatar-picker-body">
                    <span className="label">{t("onboarding.avatar")}</span>
                    <div className="avatar-picker-actions">
                      <button
                        type="button"
                        className="btn"
                        onClick={() => fileRef.current?.click()}
                      >
                        {avatarDataUrl ? t("onboarding.avatar.change") : t("onboarding.avatar.add")}
                      </button>
                      {avatarDataUrl && (
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => setAvatarDataUrl(null)}
                        >
                          {t("onboarding.avatar.remove")}
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="sr-only-input"
                    onChange={(event) => void handleAvatarChange(event)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="onboarding-username">{t("onboarding.username")}</label>
                  <input
                    id="onboarding-username"
                    className="text-input"
                    type="text"
                    autoComplete="username"
                    maxLength={60}
                    placeholder={t("onboarding.username.placeholder")}
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="onboarding-password">{t("onboarding.password")}</label>
                  <input
                    id="onboarding-password"
                    className="text-input"
                    type="password"
                    autoComplete="new-password"
                    maxLength={128}
                    placeholder={t("onboarding.password.placeholder")}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </div>
              </section>

              {error && <p className="err">{error}</p>}

              <button type="submit" className="btn primary block">
                {t("action.continue")}
              </button>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}
