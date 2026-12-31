/** Mirrors the `installment_entries` table in SQLite. */
export interface InstallmentEntry {
  id: string;
  installment_id: string;
  sequence: number;
  due_date: string;
  amount_cents: number;
  paid_at: string | null;
}

/** An installment plan with its derived outstanding total and next due date. */
export interface InstallmentPlan {
  id: string;
  title: string;
  total_debt_cents: number;
  installment_amount_cents: number;
  count: number;
  first_due_date: string;
  created_at: string;
  updated_at: string;
  entries: InstallmentEntry[];
  paid_cents: number;
  outstanding_cents: number;
  next_due_date: string | null;
  next_amount_cents: number | null;
}

export interface CreateInstallmentInput {
  title: string;
  total_debt_cents: number;
  count: number;
  installment_amount_cents: number;
  first_due_date: string;
}

/** Mirrors the `debts` table in SQLite. */
export interface Debt {
  id: string;
  creditor: string;
  amount_cents: number;
  due_date: string;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateDebtInput {
  creditor: string;
  amount_cents: number;
  due_date: string;
}
