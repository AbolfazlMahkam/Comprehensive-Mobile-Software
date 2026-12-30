import type { Locale } from "./types";

/**
 * Calendar and number formatting for all supported locales.
 * Dates are stored as plain YYYY-MM-DD Gregorian ISO calendar dates and
 * formatted without timezone conversion.
 */

const INTL_LOCALE: Record<Locale, string> = {
  en: "en-US",
  fa: "fa-IR",
  ko: "ko-KR",
};

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const PERSIAN_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "امرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

// Solar Hijri (Jalaali) conversion: Borkowski's "The Persian calendar for
// 3000 years" (1996), ported from jalaali-js (MIT), https://github.com/jalaali/jalaali-js
const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181,
  1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178,
];
const MIN_JALAALI_YEAR = BREAKS[0];
const MAX_JALAALI_YEAR = BREAKS[BREAKS.length - 1] - 1;

function div(a: number, b: number): number {
  return ~~(a / b);
}

function mod(a: number, b: number): number {
  return a - ~~(a / b) * b;
}

function gregorianToJdn(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function jdnToGregorian(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function jalCalCore(jy: number): { gy: number; march: number; jump: number; n: number } {
  if (!Number.isFinite(jy) || jy < MIN_JALAALI_YEAR || jy > MAX_JALAALI_YEAR) {
    throw new RangeError(`Jalaali year out of range: ${jy}`);
  }
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;

  for (let i = 1; i < BREAKS.length; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  const n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  return { gy, march, jump, n };
}

function leapFromCycle(jump: number, n: number): number {
  let adjusted = n;
  if (jump - n < 6) {
    adjusted = n - jump + div(jump + 4, 33) * 33;
  }
  let leap = mod(mod(adjusted + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return leap;
}

export interface SolarHijriDate {
  year: number;
  month: number;
  day: number;
}

/** Converts a Gregorian YYYY-MM-DD date to Solar Hijri (Jalaali). */
export function toSolarHijri(isoDate: string): SolarHijriDate | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const gy = Number(isoDate.slice(0, 4));
  const gm = Number(isoDate.slice(5, 7));
  const gd = Number(isoDate.slice(8, 10));
  if (gm < 1 || gm > 12 || gd < 1 || gd > 31) return null;

  try {
    const jdn = gregorianToJdn(gy, gm, gd);
    let jy = Math.min(jdnToGregorian(jdn).gy - 621, MAX_JALAALI_YEAR);
    const { gy: farvardinGy, march, jump, n } = jalCalCore(jy);
    const leap = leapFromCycle(jump, n);
    const jdn1f = gregorianToJdn(farvardinGy, 3, march);

    let k = jdn - jdn1f;
    if (k >= 0) {
      if (k <= 185) {
        return { year: jy, month: 1 + div(k, 31), day: mod(k, 31) + 1 };
      }
      k -= 186;
    } else {
      jy -= 1;
      k += 179;
      if (leap === 1) k += 1;
    }
    return { year: jy, month: 7 + div(k, 30), day: mod(k, 30) + 1 };
  } catch {
    return null;
  }
}

/** Converts a Solar Hijri (Jalaali) date to Gregorian YYYY-MM-DD. */
export function fromSolarHijri(jy: number, jm: number, jd: number): string | null {
  try {
    if (!Number.isFinite(jy) || !Number.isFinite(jm) || !Number.isFinite(jd)) return null;
    if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
    const { gy, march } = jalCalCore(jy);
    const jdn = gregorianToJdn(gy, 3, march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
    const g = jdnToGregorian(jdn);
    const iso = `${String(g.gy).padStart(4, "0")}-${String(g.gm).padStart(2, "0")}-${String(g.gd).padStart(2, "0")}`;
    // Round-trip guard
    const back = toSolarHijri(iso);
    if (!back || back.year !== jy || back.month !== jm || back.day !== jd) return null;
    return iso;
  } catch {
    return null;
  }
}

function toPersianDigits(value: string): string {
  return value.replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

function fromPersianDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

/** Parses a user-entered Solar Hijri date (YYYY-MM-DD or YYYY/MM/DD, Persian or Latin digits). */
export function parseSolarHijriInput(value: string): SolarHijriDate | null {
  const normalized = fromPersianDigits(value.trim()).replace(/\//g, "-");
  const m = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const jy = Number(m[1]);
  const jm = Number(m[2]);
  const jd = Number(m[3]);
  const iso = fromSolarHijri(jy, jm, jd);
  if (!iso) return null;
  return { year: jy, month: jm, day: jd };
}

/** Formats a Gregorian ISO date as a Solar Hijri input value (YYYY-MM-DD). */
export function toSolarHijriInputValue(isoDate: string): string {
  const j = toSolarHijri(isoDate);
  if (!j) return "";
  return `${String(j.year).padStart(4, "0")}-${String(j.month).padStart(2, "0")}-${String(j.day).padStart(2, "0")}`;
}

/** Converts a Solar Hijri input string to Gregorian ISO, or null. */
export function solarHijriInputToIso(value: string): string | null {
  const normalized = fromPersianDigits(value.trim()).replace(/\//g, "-");
  const m = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  return fromSolarHijri(Number(m[1]), Number(m[2]), Number(m[3]));
}

export function daysInSolarHijriMonth(jy: number, jm: number): number {
  if (jm >= 1 && jm <= 6) return 31;
  if (jm >= 7 && jm <= 11) return 30;
  if (jm === 12) return fromSolarHijri(jy, 12, 30) ? 30 : 29;
  return 0;
}

/** Weekday of a Solar Hijri date, 0=Saturday ... 6=Friday (Iran week). */
export function solarHijriWeekday(jy: number, jm: number, jd: number): number {
  const iso = fromSolarHijri(jy, jm, jd);
  if (!iso) return 0;
  const d = new Date(`${iso}T00:00:00Z`);
  // JS: 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
  // Iran: 0=Sat,1=Sun,2=Mon,3=Tue,4=Wed,5=Thu,6=Fri
  return (d.getUTCDay() + 1) % 7;
}

export function formatSolarHijriMonthYear(jy: number, jm: number): string {
  return `${PERSIAN_MONTHS[jm - 1]} ${toPersianDigits(String(jy))}`;
}

export function toPersianDigitsString(value: string | number): string {
  return toPersianDigits(String(value));
}

const gregorianFormatters = new Map<Locale, Intl.DateTimeFormat>();
const numberFormatters = new Map<Locale, Intl.NumberFormat>();
const integerFormatters = new Map<Locale, Intl.NumberFormat>();

/** Formats an integer using the locale's digits and grouping separators. */
export function formatNumber(value: number, locale: Locale): string {
  let formatter = integerFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.NumberFormat(INTL_LOCALE[locale], {
      maximumFractionDigits: 0,
    });
    integerFormatters.set(locale, formatter);
  }
  return formatter.format(value);
}

/** Formats a YYYY-MM-DD date in the calendar appropriate for `locale`. */
export function formatDate(isoDate: string, locale: Locale): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;

  if (locale === "fa") {
    const jalaali = toSolarHijri(isoDate);
    if (!jalaali) return isoDate;
    return `${toPersianDigits(String(jalaali.day))} ${PERSIAN_MONTHS[jalaali.month - 1]} ${toPersianDigits(String(jalaali.year))}`;
  }

  let formatter = gregorianFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(INTL_LOCALE[locale], {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    gregorianFormatters.set(locale, formatter);
  }
  return formatter.format(new Date(`${isoDate}T00:00:00Z`));
}

const CURRENCY: Record<Locale, { code: string; symbol: string; decimals: number; suffix: boolean }> = {
  en: { code: "USD", symbol: "$", decimals: 2, suffix: false },
  fa: { code: "IRT", symbol: "تومان", decimals: 0, suffix: true },
  ko: { code: "KRW", symbol: "₩", decimals: 0, suffix: false },
};

/** Formats integer cents as a locale/currency-aware money string. */
export function formatCents(cents: number, locale: Locale): string {
  const currency = CURRENCY[locale];
  let formatter = numberFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.NumberFormat(INTL_LOCALE[locale], {
      minimumFractionDigits: currency.decimals,
      maximumFractionDigits: currency.decimals,
    });
    numberFormatters.set(locale, formatter);
  }
  const amount = formatter.format(cents / 100);
  if (currency.suffix) return `${amount} ${currency.symbol}`;
  return `${currency.symbol}${amount}`;
}

/** Returns the currency label for the locale (e.g. تومان, $, ₩). */
export function getCurrencyLabel(locale: Locale): string {
  return CURRENCY[locale].symbol;
}
