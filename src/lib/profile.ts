import { isLocale, type Locale } from "./i18n/types";

export interface UserProfile {
  username: string;
  password: string;
  avatarDataUrl: string | null;
}

export interface ProfileState {
  onboardingComplete: boolean;
  /** Calendar/date format is locked to the language chosen at first launch. */
  dateLocale: Locale;
  profile: UserProfile;
}

const PROFILE_KEY = "mah.profile.v1";
const listeners = new Set<() => void>();

const DEFAULT_STATE: ProfileState = {
  onboardingComplete: false,
  dateLocale: "en",
  profile: {
    username: "",
    password: "",
    avatarDataUrl: null,
  },
};

function normalize(input: unknown): ProfileState {
  if (!input || typeof input !== "object") return DEFAULT_STATE;
  const raw = input as Partial<ProfileState> & { profile?: Partial<UserProfile> };
  const dateLocaleValue = typeof raw.dateLocale === "string" ? raw.dateLocale : null;
  const dateLocale = isLocale(dateLocaleValue) ? dateLocaleValue : DEFAULT_STATE.dateLocale;
  const profileRaw: Partial<UserProfile> =
    raw.profile && typeof raw.profile === "object" ? raw.profile : {};
  const username = typeof profileRaw.username === "string" ? profileRaw.username : "";
  const password = typeof profileRaw.password === "string" ? profileRaw.password : "";
  const avatarDataUrl =
    typeof profileRaw.avatarDataUrl === "string" && profileRaw.avatarDataUrl.startsWith("data:image/")
      ? profileRaw.avatarDataUrl
      : null;
  const onboardingComplete = raw.onboardingComplete === true && username.length > 0 && password.length > 0;
  return {
    onboardingComplete,
    dateLocale,
    profile: { username, password, avatarDataUrl },
  };
}

function readState(): ProfileState {
  try {
    const saved = localStorage.getItem(PROFILE_KEY);
    if (saved) return normalize(JSON.parse(saved));
  } catch {}
  return DEFAULT_STATE;
}

let state: ProfileState = readState();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(state));
  } catch {}
}

export function subscribeProfile(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getProfileState(): ProfileState {
  return state;
}

export function getDateLocale(): Locale {
  return state.dateLocale;
}

export function completeOnboarding(input: {
  dateLocale: Locale;
  username: string;
  password: string;
  avatarDataUrl: string | null;
}): void {
  state = {
    onboardingComplete: true,
    dateLocale: input.dateLocale,
    profile: {
      username: input.username.trim(),
      password: input.password,
      avatarDataUrl: input.avatarDataUrl,
    },
  };
  persist();
  emit();
}

export function updateProfile(patch: Partial<UserProfile>): void {
  state = {
    ...state,
    profile: {
      ...state.profile,
      ...patch,
      username: typeof patch.username === "string" ? patch.username.trim() : state.profile.username,
    },
  };
  persist();
  emit();
}

export function resetOnboarding(): void {
  state = DEFAULT_STATE;
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {}
  emit();
}
