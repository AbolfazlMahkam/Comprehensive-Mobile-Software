import {
  DEFAULT_LOCALE,
  getLocaleMeta,
  isLocale,
  type Locale,
} from "./types";
import { translate, type TranslationKey } from "./translations";

const LOCALE_KEY = "mah.locale.v1";
const listeners = new Set<() => void>();

let locale: Locale = readStoredLocale();

function detectLocale(): Locale {
  if (typeof navigator === "undefined") return DEFAULT_LOCALE;
  const preferred = navigator.languages?.length
    ? navigator.languages
    : [navigator.language];
  for (const tag of preferred) {
    const short = tag.toLowerCase().split("-")[0];
    if (isLocale(short)) return short;
  }
  return DEFAULT_LOCALE;
}

function readStoredLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_KEY);
    if (isLocale(saved)) return saved;
  } catch {}
  return detectLocale();
}

function paint(): void {
  const meta = getLocaleMeta(locale);
  document.documentElement.lang = locale;
  document.documentElement.dir = meta.dir;
  for (const listener of listeners) listener();
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLocale(): Locale {
  return locale;
}

export function setLocale(value: Locale): void {
  locale = value;
  paint();
  try {
    localStorage.setItem(LOCALE_KEY, value);
  } catch {}
}

export function t(
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  return translate(locale, key, params);
}

export function initI18n(): void {
  paint();
}
