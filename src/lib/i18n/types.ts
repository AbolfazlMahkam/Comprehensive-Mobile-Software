export type Locale = "en" | "fa" | "ko";

export interface LocaleMeta {
  id: Locale;
  /** English name of the language. */
  label: string;
  /** Name in the language itself. */
  nativeLabel: string;
  dir: "ltr" | "rtl";
  calendar: "gregorian" | "solar-hijri";
}

export const LOCALES: LocaleMeta[] = [
  { id: "en", label: "English", nativeLabel: "English", dir: "ltr", calendar: "gregorian" },
  { id: "fa", label: "Persian", nativeLabel: "فارسی", dir: "rtl", calendar: "solar-hijri" },
  { id: "ko", label: "Korean", nativeLabel: "한국어", dir: "ltr", calendar: "gregorian" },
];

export const DEFAULT_LOCALE: Locale = "en";

export function getLocaleMeta(locale: Locale): LocaleMeta {
  return LOCALES.find((item) => item.id === locale) ?? LOCALES[0];
}

export function isLocale(value: string | null): value is Locale {
  return value !== null && LOCALES.some((item) => item.id === value);
}
