import { useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import { useI18n } from "../lib/i18n";
import { getProfileState, subscribeProfile, updateProfile } from "../lib/profile";

async function readAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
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

export function ProfilePage() {
  const { t } = useI18n();
  const profileState = useSyncExternalStore(subscribeProfile, getProfileState);
  const [username, setUsername] = useState(profileState.profile.username);
  const [password, setPassword] = useState(profileState.profile.password);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(profileState.profile.avatarDataUrl);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setUsername(profileState.profile.username);
    setPassword(profileState.profile.password);
    setAvatarDataUrl(profileState.profile.avatarDataUrl);
  }, [profileState.profile.username, profileState.profile.password, profileState.profile.avatarDataUrl]);

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setAvatarDataUrl(await readAvatarFile(file));
      setMessage(null);
    } catch {
      // ignore
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const name = username.trim();
    if (!name) {
      setError(t("onboarding.error.username"));
      setMessage(null);
      return;
    }
    if (!password) {
      setError(t("onboarding.error.password"));
      setMessage(null);
      return;
    }
    setError(null);
    updateProfile({ username: name, password, avatarDataUrl });
    setMessage(t("profile.saved"));
  }

  return (
    <section className="app-section">
      <header className="page-head">
        <div>
          <h1>{t("profile.title")}</h1>
          <p>{t("profile.subtitle")}</p>
        </div>
      </header>

      <form className="form" onSubmit={handleSubmit}>
        <div className="detail-card profile-editor">
          <div className="avatar-picker">
            <div className="avatar-picker-preview avatar-picker-preview--lg" aria-hidden="true">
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
              <span className="label">{t("profile.avatar")}</span>
              <div className="avatar-picker-actions">
                <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                  {avatarDataUrl ? t("profile.avatar.change") : t("profile.avatar.add")}
                </button>
                {avatarDataUrl && (
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setAvatarDataUrl(null);
                      setMessage(null);
                    }}
                  >
                    {t("profile.avatar.remove")}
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
            <label htmlFor="profile-username">{t("profile.username")}</label>
            <input
              id="profile-username"
              className="text-input"
              type="text"
              autoComplete="username"
              maxLength={60}
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setMessage(null);
              }}
            />
          </div>

          <div className="field">
            <label htmlFor="profile-password">{t("profile.password")}</label>
            <input
              id="profile-password"
              className="text-input"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setMessage(null);
              }}
            />
          </div>

          {error && <p className="err">{error}</p>}
          {message && <p className="form-note profile-saved">{message}</p>}

          <button type="submit" className="btn primary block">
            {t("profile.save")}
          </button>

          <p className="form-note profile-local-note">{t("profile.local")}</p>
        </div>
      </form>
    </section>
  );
}
