import type { Locale } from "../types";
import { formatNumber } from "../dates";
import { en, type TranslationKey } from "./en";
import { fa } from "./fa";
import { ko } from "./ko";

export type { TranslationKey } from "./en";

export const TRANSLATIONS: Record<Locale, Record<TranslationKey, string>> = {
  en,
  fa,
  ko,
};

export function translate(
  locale: Locale,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  let text = TRANSLATIONS[locale][key] ?? en[key];
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      const formatted =
        typeof value === "number" ? formatNumber(value, locale) : value;
      text = text.split(`{${name}}`).join(formatted);
    }
  }
  return text;
}
