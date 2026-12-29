import { useSyncExternalStore } from "react";
import { getDateLocale, subscribeProfile } from "../profile";
import { getLocale, subscribeLocale, t } from "./i18n";
import { formatCents, formatDate, formatNumber, getCurrencyLabel } from "./dates";
import { getLocaleMeta } from "./types";
import type { TranslationKey } from "./translations";

/**
 * Reactive locale, direction, calendar, and translation helpers.
 * UI language follows the selected locale; date/calendar format stays locked to
 * the language chosen during first-launch onboarding.
 */
export function useI18n() {
  const locale = useSyncExternalStore(subscribeLocale, getLocale);
  const dateLocale = useSyncExternalStore(subscribeProfile, getDateLocale);
  const meta = getLocaleMeta(locale);
  const dateMeta = getLocaleMeta(dateLocale);
  return {
    locale,
    dateLocale,
    dir: meta.dir,
    calendar: dateMeta.calendar,
    currency: getCurrencyLabel(dateLocale),
    t: (key: TranslationKey, params?: Record<string, string | number>) =>
      t(key, params),
    formatDate: (isoDate: string) => formatDate(isoDate, dateLocale),
    formatCents: (cents: number) => formatCents(cents, dateLocale),
    formatNumber: (value: number) => formatNumber(value, locale),
  };
}
