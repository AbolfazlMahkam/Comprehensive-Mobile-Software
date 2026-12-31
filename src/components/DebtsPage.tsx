import { useState } from "react";
import type { Debt } from "../lib/db";
import { useI18n } from "../lib/i18n";

interface Props {
  debts: Debt[];
  loading: boolean;
  error: string | null;
  onAdd: () => void;
  onMarkPaid: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onBack: () => void;
}

export function DebtsPage({ debts, loading, error, onAdd, onMarkPaid, onDelete, onBack }: Props) {
  const { t, formatCents, formatDate } = useI18n();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const outstanding = debts.filter((d) => !d.paid_at).reduce((sum, d) => sum + d.amount_cents, 0);

  async function handlePay(id: string) {
    setBusyId(id);
    setActionError(null);
    try { await onMarkPaid(id); } catch (cause) { setActionError(String(cause)); } finally { setBusyId(null); }
  }

  return (
    <section className="app-section">
      <header className="page-head page-head--with-back">
        <button type="button" className="icon-btn back-btn" aria-label={t("action.back")} onClick={onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <div className="page-head-text">
          <h1>{t("debts.title")}</h1>
          <p>{t("debts.subtitle")}</p>
        </div>
        <button type="button" className="btn primary add-btn" onClick={onAdd}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          <span>{t("action.add")}</span>
        </button>
      </header>

      {error && <p className="err">{error}</p>}
      {actionError && <p className="err">{actionError}</p>}

      {!loading && debts.length > 0 && (
        <div className="detail-card debt-summary-card">
          <span className="summary-label">{t("installments.summary.outstanding")}</span>
          <strong className="summary-value">{formatCents(outstanding)}</strong>
        </div>
      )}

      {loading ? (
        <div className="detail-card empty-card">{t("debts.loading")}</div>
      ) : debts.length === 0 ? (
        <div className="detail-card empty-card">
          <p className="empty-title">{t("debts.empty.title")}</p>
          <p className="form-note">{t("debts.empty.body")}</p>
          <button type="button" className="btn primary" onClick={onAdd}>{t("debts.empty.cta")}</button>
        </div>
      ) : (
        <div className="plan-list">
          {debts.map((debt) => {
            const paid = debt.paid_at !== null;
            return (
              <article key={debt.id} className={`plan-card debt-card${paid ? " is-paid" : ""}`}>
                <header className="plan-head">
                  <div className="plan-title-wrap">
                    <h2 className="plan-title">{debt.creditor}</h2>
                    <span className="plan-progress-label">{paid ? t("debts.paid") : t("debts.unpaid")}</span>
                  </div>
                  {confirmId === debt.id ? (
                    <div className="plan-delete-confirm">
                      <button type="button" className="link-btn danger-text" onClick={() => { setConfirmId(null); void onDelete(debt.id); }}>{t("action.confirm")}</button>
                      <button type="button" className="link-btn" onClick={() => setConfirmId(null)}>{t("action.cancel")}</button>
                    </div>
                  ) : (
                    <button type="button" className="link-btn muted-text" onClick={() => setConfirmId(debt.id)}>{t("action.delete")}</button>
                  )}
                </header>

                <div className="plan-summary debt-summary-grid">
                  <div className="summary-cell">
                    <span className="summary-label">{t("debts.amount")}</span>
                    <strong className="summary-value">{formatCents(debt.amount_cents)}</strong>
                  </div>
                  <div className="summary-cell">
                    <span className="summary-label">{t("debts.dueDate")}</span>
                    <strong className="summary-value">{formatDate(debt.due_date)}</strong>
                  </div>
                </div>

                {!paid && (
                  <button type="button" className="btn pay-btn debt-pay-btn" disabled={busyId !== null} onClick={() => void handlePay(debt.id)}>
                    {busyId === debt.id ? t("action.saving") : t("debts.markPaid")}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
