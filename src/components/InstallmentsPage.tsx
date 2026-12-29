import { useState } from "react";
import type { InstallmentEntry, InstallmentPlan } from "../lib/db";
import { formatCents, formatDisplayDate } from "../lib/installments/schedule";

interface InstallmentsPageProps {
  plans: InstallmentPlan[];
  loading: boolean;
  error: string | null;
  onAdd: () => void;
  onMarkPaid: (entryId: string) => Promise<void>;
  onDelete: (planId: string) => Promise<void>;
}

function EntryRow({
  entry,
  busy,
  onPay,
}: {
  entry: InstallmentEntry;
  busy: boolean;
  onPay: (entryId: string) => void;
}) {
  const paid = entry.paid_at !== null;
  return (
    <li className={`entry-row${paid ? " entry-row--paid" : ""}`}>
      <span className="entry-seq">#{entry.sequence}</span>
      <span className="entry-info">
        <span className="entry-date">{formatDisplayDate(entry.due_date)}</span>
        <span className="entry-status">{paid ? "Paid" : "Upcoming"}</span>
      </span>
      <span className="entry-amount">{formatCents(entry.amount_cents)}</span>
      {paid ? (
        <span className="entry-paid-mark" aria-label="Paid">
          ✓
        </span>
      ) : (
        <button
          type="button"
          className="btn pay-btn"
          disabled={busy}
          onClick={() => onPay(entry.id)}
        >
          {busy ? "Saving…" : "Mark as Paid"}
        </button>
      )}
    </li>
  );
}

function PlanCard({
  plan,
  onMarkPaid,
  onDelete,
}: {
  plan: InstallmentPlan;
  onMarkPaid: (entryId: string) => Promise<void>;
  onDelete: (planId: string) => Promise<void>;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [busyEntry, setBusyEntry] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const paidCount = plan.entries.filter((entry) => entry.paid_at !== null).length;
  const nextEntry = plan.entries.find((entry) => entry.paid_at === null) ?? null;
  const progress =
    plan.total_debt_cents > 0
      ? Math.round((plan.paid_cents / plan.total_debt_cents) * 100)
      : 0;
  const detailsId = `installments-${plan.id}`;

  async function handlePay(entryId: string) {
    setBusyEntry(entryId);
    setActionError(null);
    try {
      await onMarkPaid(entryId);
    } catch (cause) {
      setActionError(String(cause));
    } finally {
      setBusyEntry(null);
    }
  }

  return (
    <article className="plan-card">
      <header className="plan-head">
        <div className="plan-title-wrap">
          <h2 className="plan-title">{plan.title}</h2>
          <span className="plan-progress-label">
            {paidCount} / {plan.count} paid
          </span>
        </div>
        {confirmDelete ? (
          <div className="plan-delete-confirm">
            <button
              type="button"
              className="link-btn danger-text"
              onClick={() => {
                setConfirmDelete(false);
                void onDelete(plan.id);
              }}
            >
              Confirm
            </button>
            <button
              type="button"
              className="link-btn"
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="link-btn muted-text"
            onClick={() => setConfirmDelete(true)}
          >
            Delete
          </button>
        )}
      </header>

      <div className="plan-summary">
        <div className="summary-cell">
          <span className="summary-label">Total outstanding debt</span>
          <strong className="summary-value">
            {formatCents(plan.outstanding_cents)}
          </strong>
          <span className="summary-sub">
            of {formatCents(plan.total_debt_cents)} total
          </span>
        </div>
        <div className="summary-cell">
          <span className="summary-label">Next installment</span>
          <strong className="summary-value">
            {plan.next_due_date
              ? formatDisplayDate(plan.next_due_date)
              : "All paid"}
          </strong>
          <span className="summary-sub">
            {plan.next_amount_cents !== null
              ? `${formatCents(plan.next_amount_cents)} due`
              : "No remaining balance"}
          </span>
        </div>
        <div className="summary-cell">
          <span className="summary-label">Per installment</span>
          <strong className="summary-value">
            {formatCents(plan.installment_amount_cents)}
          </strong>
          <span className="summary-sub">{plan.count} monthly installments</span>
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${plan.title} progress`}
      >
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="entry-section">
        {!expanded &&
          (nextEntry ? (
            <ul className="entry-list">
              <EntryRow
                entry={nextEntry}
                busy={busyEntry !== null}
                onPay={(entryId) => void handlePay(entryId)}
              />
            </ul>
          ) : (
            <div className="detail-card all-paid-card">All installments paid</div>
          ))}

        {plan.count > 1 && (
          <button
            type="button"
            className="link-btn expand-btn"
            aria-expanded={expanded}
            aria-controls={detailsId}
            onClick={() => setExpanded((value) => !value)}
          >
            <span>
              {expanded
                ? "Hide installments"
                : `Show all installments (${plan.count})`}
            </span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        )}

        <div
          id={detailsId}
          className={`installments-expand${expanded ? " expanded" : ""}`}
        >
          <div className="installments-expand-inner">
            <ul className="entry-list">
              {plan.entries.map((entry) => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  busy={busyEntry !== null}
                  onPay={(entryId) => void handlePay(entryId)}
                />
              ))}
            </ul>
          </div>
        </div>
      </div>

      {actionError && <p className="err">{actionError}</p>}
    </article>
  );
}

export function InstallmentsPage({
  plans,
  loading,
  error,
  onAdd,
  onMarkPaid,
  onDelete,
}: InstallmentsPageProps) {
  return (
    <section className="app-section">
      <header className="page-head">
        <div>
          <h1>Installments</h1>
          <p>Track debts and their monthly payment schedule.</p>
        </div>
        <button type="button" className="btn primary add-btn" onClick={onAdd}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>Add</span>
        </button>
      </header>

      {error && <p className="err">{error}</p>}

      {loading ? (
        <div className="detail-card empty-card">Loading installments…</div>
      ) : plans.length === 0 ? (
        <div className="detail-card empty-card">
          <p className="empty-title">No installments yet</p>
          <p className="form-note">
            Add an installment to set up a monthly schedule and track your
            remaining debt.
          </p>
          <button type="button" className="btn primary" onClick={onAdd}>
            Add Installment
          </button>
        </div>
      ) : (
        <div className="plan-list">
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              onMarkPaid={onMarkPaid}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
