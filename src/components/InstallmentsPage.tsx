import { useState } from "react";
import type { InstallmentEntry, InstallmentPlan } from "../lib/db";
import { useI18n } from "../lib/i18n";

interface InstallmentsPageProps {
  plans: InstallmentPlan[];
  loading: boolean;
  error: string | null;
  onAdd: () => void;
  onMarkPaid: (entryId: string) => Promise<void>;
  onDelete: (planId: string) => Promise<void>;
  onBack: () => void;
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
  const { t, formatDate, formatCents, formatNumber } = useI18n();
  const paid = entry.paid_at !== null;
  return (
    <li className={`entry-row${paid ? " entry-row--paid" : ""}`}>
      <span className="entry-seq">#{formatNumber(entry.sequence)}</span>
      <span className="entry-info">
        <span className="entry-date">{formatDate(entry.due_date)}</span>
        <span className="entry-status">
          {t(paid ? "installments.entry.paid" : "installments.entry.upcoming")}
        </span>
      </span>
      <span className="entry-amount">{formatCents(entry.amount_cents)}</span>
      {paid ? (
        <span className="entry-paid-mark" aria-label={t("installments.entry.paid")}>
          ✓
        </span>
      ) : (
        <button
          type="button"
          className="btn pay-btn"
          disabled={busy}
          onClick={() => onPay(entry.id)}
        >
          {busy ? t("action.saving") : t("installments.entry.markPaid")}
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
  const { t, formatDate, formatCents } = useI18n();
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
            {t("installments.progress", { paid: paidCount, count: plan.count })}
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
              {t("action.confirm")}
            </button>
            <button
              type="button"
              className="link-btn"
              onClick={() => setConfirmDelete(false)}
            >
              {t("action.cancel")}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="link-btn muted-text"
            onClick={() => setConfirmDelete(true)}
          >
            {t("action.delete")}
          </button>
        )}
      </header>

      <div className="plan-summary">
        <div className="summary-cell">
          <span className="summary-label">
            {t("installments.summary.outstanding")}
          </span>
          <strong className="summary-value">
            {formatCents(plan.outstanding_cents)}
          </strong>
          <span className="summary-sub">
            {t("installments.summary.ofTotal", {
              amount: formatCents(plan.total_debt_cents),
            })}
          </span>
        </div>
        <div className="summary-cell">
          <span className="summary-label">{t("installments.summary.next")}</span>
          <strong className="summary-value">
            {plan.next_due_date
              ? formatDate(plan.next_due_date)
              : t("installments.summary.allPaid")}
          </strong>
          <span className="summary-sub">
            {plan.next_amount_cents !== null
              ? t("installments.summary.due", {
                  amount: formatCents(plan.next_amount_cents),
                })
              : t("installments.summary.noBalance")}
          </span>
        </div>
        <div className="summary-cell">
          <span className="summary-label">{t("installments.summary.per")}</span>
          <strong className="summary-value">
            {formatCents(plan.installment_amount_cents)}
          </strong>
          <span className="summary-sub">
            {t("installments.summary.monthlyCount", { count: plan.count })}
          </span>
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t("installments.progress.aria", { title: plan.title })}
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
            <div className="detail-card all-paid-card">
              {t("installments.entry.allPaid")}
            </div>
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
                ? t("installments.expand.hide")
                : t("installments.expand.show", { count: plan.count })}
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
  onBack,
}: InstallmentsPageProps) {
  const { t } = useI18n();
  return (
    <section className="app-section">
      <header className="page-head page-head--with-back">
        <button
          type="button"
          className="icon-btn back-btn"
          aria-label={t("action.back")}
          onClick={onBack}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <div className="page-head-text">
          <h1>{t("installments.title")}</h1>
          <p>{t("installments.subtitle")}</p>
        </div>
        <button type="button" className="btn primary add-btn" onClick={onAdd}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>{t("action.add")}</span>
        </button>
      </header>

      {error && <p className="err">{error}</p>}

      {loading ? (
        <div className="detail-card empty-card">
          {t("installments.loading")}
        </div>
      ) : plans.length === 0 ? (
        <div className="detail-card empty-card">
          <p className="empty-title">{t("installments.empty.title")}</p>
          <p className="form-note">{t("installments.empty.body")}</p>
          <button type="button" className="btn primary" onClick={onAdd}>
            {t("installments.empty.cta")}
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
