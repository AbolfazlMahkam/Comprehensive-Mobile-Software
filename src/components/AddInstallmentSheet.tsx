import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { CreateInstallmentInput } from "../lib/db";
import {
  buildSchedulePreview,
  formatCents,
  formatDisplayDate,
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

  const effectiveAmount =
    count === 1 ? totalCents : amountCents;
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
      setError("Enter an installment title.");
      return;
    }
    if (totalCents === null) {
      setError("Enter a valid total debt amount (up to 2 decimal places).");
      return;
    }
    if (count === null) {
      setError("Number of installments must be between 1 and 240.");
      return;
    }
    if (amountCents === null) {
      setError("Enter a valid amount for each installment.");
      return;
    }
    if (lastAmount === null || lastAmount <= 0) {
      setError("Each installment amount is too large for the total debt.");
      return;
    }
    if (!isValidDate(firstDueDate)) {
      setError("Enter a valid date for the first installment.");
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
    <Sheet open={open} title="Add Installment" onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="installment-title">Title</label>
          <input
            id="installment-title"
            className="text-input"
            type="text"
            maxLength={120}
            placeholder="e.g. Laptop, Car, Tuition"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label htmlFor="installment-total">Total debt amount</label>
          <input
            id="installment-total"
            className="text-input"
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={totalDebt}
            onChange={(event) => setTotalDebt(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="installment-count">Number of installments</label>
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
            <label htmlFor="installment-amount">Amount per installment</label>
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
                Auto-fill
              </button>
            )}
          </div>
          <input
            id="installment-amount"
            className="text-input"
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(event) => {
              setAmountTouched(true);
              setAmount(event.target.value);
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="installment-date">First installment due date</label>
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
            <div className="section-label">Schedule preview</div>
            <ul className="preview-list">
              {preview.slice(0, 3).map((item) => (
                <li key={item.sequence}>
                  <span>#{item.sequence}</span>
                  <span>{formatDisplayDate(item.due_date)}</span>
                  <span>{formatCents(item.amount_cents)}</span>
                </li>
              ))}
              {preview.length > 4 && (
                <li className="preview-more">… {preview.length - 4} more</li>
              )}
              {preview.length > 3 && (
                <li>
                  <span>#{preview[preview.length - 1].sequence}</span>
                  <span>
                    {formatDisplayDate(preview[preview.length - 1].due_date)}
                  </span>
                  <span>
                    {formatCents(preview[preview.length - 1].amount_cents)}
                  </span>
                </li>
              )}
            </ul>
            <p className="form-note">
              Subsequent installments are due on day{' '}
              {Number(firstDueDate.slice(8, 10))} of each following month
              {hasRemainder && lastAmount !== null
                ? ` · last installment adjusted to ${formatCents(lastAmount)} to match the total debt`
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
            Cancel
          </button>
          <button
            type="submit"
            className="btn primary block"
            disabled={saving}
          >
            {saving ? "Saving…" : "Save Installment"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
