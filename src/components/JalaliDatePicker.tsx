import { useEffect, useMemo, useState } from "react";
import {
  daysInSolarHijriMonth,
  formatSolarHijriMonthYear,
  fromSolarHijri,
  solarHijriWeekday,
  toPersianDigitsString,
  toSolarHijri,
} from "../lib/i18n";

interface Props {
  /** Gregorian ISO YYYY-MM-DD */
  value: string;
  onChange: (isoDate: string) => void;
}

const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"]; // Sat..Fri

export function JalaliDatePicker({ value, onChange }: Props) {
  const selected = toSolarHijri(value);
  const today = toSolarHijri(new Date().toISOString().slice(0, 10));
  const [viewYear, setViewYear] = useState(selected?.year ?? today?.year ?? 1405);
  const [viewMonth, setViewMonth] = useState(selected?.month ?? today?.month ?? 1);

  useEffect(() => {
    if (!selected) return;
    setViewYear(selected.year);
    setViewMonth(selected.month);
  }, [selected?.year, selected?.month]);

  const cells = useMemo(() => {
    const days = daysInSolarHijriMonth(viewYear, viewMonth);
    const firstWeekday = solarHijriWeekday(viewYear, viewMonth, 1); // 0=Sat
    const items: Array<{ day: number; iso: string } | null> = [];
    for (let i = 0; i < firstWeekday; i++) items.push(null);
    for (let day = 1; day <= days; day++) {
      const iso = fromSolarHijri(viewYear, viewMonth, day);
      if (iso) items.push({ day, iso });
    }
    return items;
  }, [viewYear, viewMonth]);

  function prevMonth() {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }
  function nextMonth() {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  return (
    <div className="jalali-picker" dir="rtl">
      <div className="jalali-picker-head">
        <button type="button" className="icon-btn jalali-nav" onClick={prevMonth} aria-label="ماه قبل">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </button>
        <div className="jalali-picker-title">{formatSolarHijriMonthYear(viewYear, viewMonth)}</div>
        <button type="button" className="icon-btn jalali-nav" onClick={nextMonth} aria-label="ماه بعد">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </button>
      </div>
      <div className="jalali-picker-weekdays">
        {WEEKDAYS.map((w) => (
          <span key={w} className="jalali-weekday">{w}</span>
        ))}
      </div>
      <div className="jalali-picker-grid">
        {cells.map((cell, i) =>
          cell ? (
            <button
              key={cell.iso}
              type="button"
              className={[
                "jalali-day",
                selected?.year === viewYear && selected?.month === viewMonth && selected?.day === cell.day ? "selected" : "",
                today?.year === viewYear && today?.month === viewMonth && today?.day === cell.day ? "today" : "",
              ].filter(Boolean).join(" ")}
              onClick={() => onChange(cell.iso)}
            >
              {toPersianDigitsString(cell.day)}
            </button>
          ) : (
            <span key={`e-${i}`} className="jalali-day empty" />
          ),
        )}
      </div>
    </div>
  );
}
