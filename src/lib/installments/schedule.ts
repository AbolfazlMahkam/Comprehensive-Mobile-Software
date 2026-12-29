/**
 * Money and date helpers for installment plans. Amounts are integer cents
 * (minor units) throughout the app; the Rust layer stores the same integers.
 */

const numberFormat = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCents(cents: number): string {
  return numberFormat.format(cents / 100);
}

/** Parses a decimal string (`.` or `,` separator) into integer cents. */
export function parseAmountToCents(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function parseCount(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const count = Number(trimmed);
  return Number.isSafeInteger(count) && count >= 1 && count <= 240 ? count : null;
}

export function suggestInstallmentCents(totalCents: number, count: number): number {
  if (totalCents <= 0 || count < 1) return 0;
  return Math.max(1, Math.round(totalCents / count));
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 1:
    case 3:
    case 5:
    case 7:
    case 8:
    case 10:
    case 12:
      return 31;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    case 2:
      return isLeapYear(year) ? 29 : 28;
    default:
      return 0;
  }
}

/** Validates a local calendar date in YYYY-MM-DD form. */
export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** Mirrors `add_months_clamped` in `src-tauri/src/db/mod.rs`. */
export function addMonthsClamped(isoDate: string, months: number): string | null {
  if (!isValidDate(isoDate)) return null;
  const [year, month, day] = isoDate.split("-").map(Number);
  const total = year * 12 + (month - 1) + months;
  if (total < 0) return null;
  const targetYear = Math.floor(total / 12);
  const targetMonth = (total % 12) + 1;
  const targetDay = Math.min(day, daysInMonth(targetYear, targetMonth));
  return `${String(targetYear).padStart(4, "0")}-${String(targetMonth).padStart(2, "0")}-${String(targetDay).padStart(2, "0")}`;
}

export function todayIsoDate(): string {
  const now = new Date();
  return `${String(now.getFullYear()).padStart(4, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Formats YYYY-MM-DD without timezone conversion. */
export function formatDisplayDate(isoDate: string): string {
  if (!isValidDate(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export interface SchedulePreviewItem {
  sequence: number;
  due_date: string;
  amount_cents: number;
}

/** Builds the same schedule the native layer will persist. */
export function buildSchedulePreview(
  firstDueDate: string,
  count: number,
  amountCents: number,
  totalCents: number,
): SchedulePreviewItem[] {
  if (!isValidDate(firstDueDate) || count < 1 || count > 240 || amountCents <= 0 || totalCents <= 0) {
    return [];
  }
  const effectiveAmount = count === 1 ? totalCents : amountCents;
  const lastAmount = totalCents - effectiveAmount * (count - 1);
  if (lastAmount <= 0) return [];

  const items: SchedulePreviewItem[] = [];
  for (let sequence = 1; sequence <= count; sequence++) {
    const dueDate = addMonthsClamped(firstDueDate, sequence - 1);
    if (!dueDate) return [];
    items.push({
      sequence,
      due_date: dueDate,
      amount_cents: sequence === count ? lastAmount : effectiveAmount,
    });
  }
  return items;
}
