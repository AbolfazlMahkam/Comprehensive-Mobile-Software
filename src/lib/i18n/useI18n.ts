import { useSyncExternalStore } from "react";
import { getLocale, subscribeLocale, t } from "./i18n";
import { formatCents, formatDate, formatNumber } from "./dates";
import { getLocaleMeta } from "./types";
import type { TranslationKey } from "./translations";

/** Reactive locale, direction, calendar, and translation helpers. */
export function useI18n() {
  const locale = useSyncExternalStore(subscribeLocale, getLocale);
  const meta = getLocaleMeta(locale);
  return {
    locale,
    dir: meta.dir,
    calendar: meta.calendar,
    t: (key: TranslationKey, params?: Record<string, string | number>) =>
      t(key, params),
    formatDate: (isoDate: string) => formatDate(isoDate, locale),
    formatCents: (cents: number) => formatCents(cents, locale),
    formatNumber: (value: number) => formatNumber(value, locale),
  };
}
