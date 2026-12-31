import { useEffect, useState, type FormEvent } from "react";
import type { CreateDebtInput } from "../lib/db";
import { useI18n, solarHijriInputToIso, toSolarHijriInputValue } from "../lib/i18n";
import { isValidDate, parseAmountToCents, todayIsoDate } from "../lib/installments/schedule";
import { JalaliDatePicker } from "./JalaliDatePicker";
import { Sheet } from "./Sheet";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreate: (input: CreateDebtInput) => Promise<void>;
}

export function AddDebtSheet({ open, onClose, onCreate }: Props) {
  const { t, currency, dateLocale } = useI18n();
  const isJalali = dateLocale === "fa";
  const [creditor, setCreditor] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(todayIsoDate);
  const [jalaliDateText, setJalaliDateText] = useState(() => toSolarHijriInputValue(todayIsoDate()));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const today = todayIsoDate();
    setCreditor("");
    setAmount("");
    setDueDate(today);
    setJalaliDateText(toSolarHijriInputValue(today));
    setError(null);
    setSaving(false);
  }, [open]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const name = creditor.trim();
    if (!name) { setError(t("debts.error.creditor")); return; }
    const amountCents = parseAmountToCents(amount);
    if (amountCents === null) { setError(t("debts.error.amount")); return; }
    const resolvedDate = isJalali ? solarHijriInputToIso(jalaliDateText) : dueDate;
    if (!resolvedDate || !isValidDate(resolvedDate)) { setError(t("debts.error.date")); return; }

    setSaving(true);
    try {
      await onCreate({ creditor: name, amount_cents: amountCents, due_date: resolvedDate });
      onClose();
    } catch (cause) {
      setError(String(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} title={t("debts.add.title")} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="debt-creditor">{t("debts.add.creditor")}</label>
          <input id="debt-creditor" className="text-input" type="text" maxLength={120}
            placeholder={t("debts.add.creditor.placeholder")} value={creditor}
            onChange={(e) => setCreditor(e.target.value)} autoComplete="off" />
        </div>

        <div className="field">
          <label htmlFor="debt-amount">{t("debts.add.amount")} ({currency})</label>
          <input id="debt-amount" className="text-input" type="text" inputMode="decimal"
            placeholder={isJalali ? "۰" : "0.00"} value={amount}
            onChange={(e) => setAmount(e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="debt-date">{t("debts.add.date")}</label>
          {isJalali ? (
            <div className="jalali-date-field">
              <input id="debt-date" className="text-input" type="text" inputMode="numeric"
                placeholder="۱۴۰۵-۰۱-۰۱" value={jalaliDateText} dir="ltr"
                onChange={(e) => {
                  const next = e.target.value;
                  setJalaliDateText(next);
                  const iso = solarHijriInputToIso(next);
                  if (iso) setDueDate(iso);
                }} />
              <JalaliDatePicker value={dueDate} onChange={(iso) => { setDueDate(iso); setJalaliDateText(toSolarHijriInputValue(iso)); }} />
            </div>
          ) : (
            <input id="debt-date" className="text-input" type="date" value={dueDate}
              onChange={(e) => setDueDate(e.target.value)} />
          )}
        </div>

        {error && <p className="err">{error}</p>}

        <div className="row sheet-actions">
          <button type="button" className="btn block" onClick={onClose} disabled={saving}>{t("action.cancel")}</button>
          <button type="submit" className="btn primary block" disabled={saving}>{saving ? t("action.saving") : t("debts.add.save")}</button>
        </div>
      </form>
    </Sheet>
  );
}
