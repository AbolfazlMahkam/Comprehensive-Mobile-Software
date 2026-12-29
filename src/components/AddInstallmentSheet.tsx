import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { CreateInstallmentInput } from "../lib/db";
import { useI18n } from "../lib/i18n";
import {
  buildSchedulePreview,
  isValidDate,
  parseAmountToCents,
  parseCount,
  suggestInstallmentCents,
  todayIsoDate,
} from "../lib/installments/schedule";
import { Sheet } from "./Sheet";

interface AddInstallmentSheetProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: CreateInstallmentInput) => Promise<void>;
}

export function AddInstallmentSheet({
  open,
  onClose,
  onCreate,
}: AddInstallmentSheetProps) {
  const { t, formatDate, formatCents, formatNumber, currency, dateLocale } = useI18n();
  const amountPlaceholder = dateLocale === "fa" ? "۰" : "0.00";
  const [title, setTitle] = useState("");
  const [totalDebt, setTotalDebt] = useState("");
  const [countText, setCountText] = useState("1");
  const [amount, setAmount] = useState("");
  const [amountTouched, setAmountTouched] = useState(false);
  const [firstDueDate, setFirstDueDate] = useState(todayIsoDate);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle("");
    setTotalDebt("");
    setCountText("1");
    setAmount("");
    setAmountTouched(false);
    setFirstDueDate(todayIsoDate());
    setError(null);
    setSaving(false);
  }, [open]);

  const totalCents = parseAmountToCents(totalDebt);
  const count = parseCount(countText);
  const amountCents = parseAmountToCents(amount);

  useEffect(() => {
    if (amountTouched || !totalCents || !count) return;
    setAmount((suggestInstallmentCents(totalCents, count) / 100).toFixed(2));
  }, [amountTouched, totalCents, count]);

  const preview = useMemo(
    () =>
      totalCents && count && amountCents
        ? buildSchedulePreview(firstDueDate, count, amountCents, totalCents)
        : [],
    [firstDueDate, count, amountCents, totalCents],
  );

  const effectiveAmount = count === 1 ? totalCents : amountCents;
  const lastAmount =
    totalCents && count && effectiveAmount
      ? totalCents - effectiveAmount * (count - 1)
      : null;
  const hasRemainder =
    lastAmount !== null &&
    lastAmount !== effectiveAmount &&
    lastAmount > 0 &&
    (count ?? 0) > 1;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError(t("add.error.title"));
      return;
    }
    if (totalCents === null) {
      setError(t("add.error.total"));
      return;
    }
    if (count === null) {
      setError(t("add.error.count"));
      return;
    }
    if (amountCents === null) {
      setError(t("add.error.amount"));
      return;
    }
    if (lastAmount === null || lastAmount <= 0) {
      setError(t("add.error.tooLarge"));
      return;
    }
    if (!isValidDate(firstDueDate)) {
      setError(t("add.error.date"));
      return;
    }

    setSaving(true);
    try {
      await onCreate({
        title: title.trim(),
        total_debt_cents: totalCents,
        count,
        installment_amount_cents: count === 1 ? totalCents : amountCents,
        first_due_date: firstDueDate,
      });
      onClose();
    } catch (cause) {
      setError(String(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} title={t("add.title")} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="installment-title">{t("add.field.title")}</label>
          <input
            id="installment-title"
            className="text-input"
            type="text"
            maxLength={120}
            placeholder={t("add.field.title.placeholder")}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label htmlFor="installment-total">{t("add.field.total")} ({currency})</label>
          <input
            id="installment-total"
            className="text-input"
            type="text"
            inputMode="decimal"
            placeholder={amountPlaceholder}
            value={totalDebt}
            onChange={(event) => setTotalDebt(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="installment-count">{t("add.field.count")}</label>
          <input
            id="installment-count"
            className="text-input"
            type="text"
            inputMode="numeric"
            placeholder="1"
            value={countText}
            onChange={(event) => setCountText(event.target.value)}
          />
        </div>

        <div className="field">
          <div className="field-head">
            <label htmlFor="installment-amount">{t("add.field.amount")} ({currency})</label>
            {amountTouched && (
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setAmountTouched(false);
                  if (totalCents && count) {
                    setAmount(
                      (suggestInstallmentCents(totalCents, count) / 100).toFixed(2),
                    );
                  }
                }}
              >
                {t("add.field.autoFill")}
              </button>
            )}
          </div>
          <input
            id="installment-amount"
            className="text-input"
            type="text"
            inputMode="decimal"
            placeholder={amountPlaceholder}
            value={amount}
            onChange={(event) => {
              setAmountTouched(true);
              setAmount(event.target.value);
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="installment-date">{t("add.field.date")}</label>
          <input
            id="installment-date"
            className="text-input"
            type="date"
            value={firstDueDate}
            onChange={(event) => setFirstDueDate(event.target.value)}
          />
        </div>

        {preview.length > 0 && (
          <div className="detail-card preview-card">
            <div className="section-label">{t("add.preview.title")}</div>
            <ul className="preview-list">
              {preview.slice(0, 3).map((item) => (
                <li key={item.sequence}>
                  <span>#{formatNumber(item.sequence)}</span>
                  <span>{formatDate(item.due_date)}</span>
                  <span>{formatCents(item.amount_cents)}</span>
                </li>
              ))}
              {preview.length > 4 && (
                <li className="preview-more">
                  {t("add.preview.more", { count: preview.length - 4 })}
                </li>
              )}
              {preview.length > 3 && (
                <li>
                  <span>#{formatNumber(preview[preview.length - 1].sequence)}</span>
                  <span>{formatDate(preview[preview.length - 1].due_date)}</span>
                  <span>
                    {formatCents(preview[preview.length - 1].amount_cents)}
                  </span>
                </li>
              )}
            </ul>
            <p className="form-note">
              {t("add.preview.note", {
                day: formatNumber(Number(firstDueDate.slice(8, 10))),
              })}
              {hasRemainder && lastAmount !== null
                ? ` · ${t("add.preview.remainder", { amount: formatCents(lastAmount) })}`
                : ""}
              .
            </p>
          </div>
        )}

        {error && <p className="err">{error}</p>}

        <div className="row sheet-actions">
          <button
            type="button"
            className="btn block"
            onClick={onClose}
            disabled={saving}
          >
            {t("action.cancel")}
          </button>
          <button
            type="submit"
            className="btn primary block"
            disabled={saving}
          >
            {saving ? t("action.saving") : t("add.save")}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
