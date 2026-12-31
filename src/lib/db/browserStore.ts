import { buildSchedulePreview } from "../installments/schedule";
import type { LocalStore } from "./store";
import type { CreateDebtInput, CreateInstallmentInput, Debt, InstallmentPlan } from "./types";

const STORAGE_KEY = "mah.installments.v1";
const DEBTS_STORAGE_KEY = "mah.debts.v1";

/**
 * Browser-only fallback for `npm run dev` / `vite preview`, where the Tauri IPC
 * bridge (`window.__TAURI_INTERNALS__`) is absent. Inside the Android Tauri
 * WebView, `tauriLocalStore` is used instead and data lives in SQLite.
 */
function readPlans(): InstallmentPlan[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InstallmentPlan[]) : [];
  } catch {
    return [];
  }
}

function writePlans(plans: InstallmentPlan[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
}

function decorate(plan: InstallmentPlan): InstallmentPlan {
  let paidCents = 0;
  let outstandingCents = 0;
  let nextDueDate: string | null = null;
  let nextAmountCents: number | null = null;

  for (const entry of plan.entries) {
    if (entry.paid_at !== null) {
      paidCents += entry.amount_cents;
    } else {
      outstandingCents += entry.amount_cents;
      if (nextDueDate === null) {
        nextDueDate = entry.due_date;
        nextAmountCents = entry.amount_cents;
      }
    }
  }

  return {
    ...plan,
    paid_cents: paidCents,
    outstanding_cents: outstandingCents,
    next_due_date: nextDueDate,
    next_amount_cents: nextAmountCents,
  };
}

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const browserLocalStore: LocalStore = {
  async listInstallments() {
    return readPlans().map(decorate);
  },

  async createInstallment(input: CreateInstallmentInput) {
    const title = input.title.trim();
    if (!title || title.length > 120) {
      throw new Error("Title must be between 1 and 120 characters");
    }
    const preview = buildSchedulePreview(
      input.first_due_date,
      input.count,
      input.installment_amount_cents,
      input.total_debt_cents,
    );
    if (preview.length !== input.count) {
      throw new Error("Invalid installment details");
    }

    const now = new Date().toISOString();
    const id = newId();
    const effectiveAmount =
      input.count === 1
        ? input.total_debt_cents
        : input.installment_amount_cents;
    const plan: InstallmentPlan = decorate({
      id,
      title,
      total_debt_cents: input.total_debt_cents,
      installment_amount_cents: effectiveAmount,
      count: input.count,
      first_due_date: input.first_due_date,
      created_at: now,
      updated_at: now,
      entries: preview.map((item) => ({
        id: newId(),
        installment_id: id,
        sequence: item.sequence,
        due_date: item.due_date,
        amount_cents: item.amount_cents,
        paid_at: null,
      })),
      paid_cents: 0,
      outstanding_cents: 0,
      next_due_date: null,
      next_amount_cents: null,
    });

    writePlans([plan, ...readPlans()]);
    return plan;
  },

  async markInstallmentPaid(entryId: string) {
    const plans = readPlans();
    const now = new Date().toISOString();
    let updated: InstallmentPlan | null = null;

    const next = plans.map((plan) => {
      if (!plan.entries.some((entry) => entry.id === entryId)) return plan;
      const candidate = decorate({
        ...plan,
        updated_at: now,
        entries: plan.entries.map((entry) =>
          entry.id === entryId && entry.paid_at === null
            ? { ...entry, paid_at: now }
            : entry,
        ),
      });
      updated = candidate;
      return candidate;
    });

    if (!updated) throw new Error(`not found: installment entry ${entryId}`);
    writePlans(next);
    return updated;
  },

  async deleteInstallment(planId: string) {
    const plans = readPlans();
    const next = plans.filter((plan) => plan.id !== planId);
    writePlans(next);
    return next.length !== plans.length;
  },

  async listDebts() {
    try {
      const raw = localStorage.getItem(DEBTS_STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Debt[]) : [];
    } catch {
      return [];
    }
  },

  async createDebt(input: CreateDebtInput) {
    const creditor = input.creditor.trim();
    if (!creditor || creditor.length > 120) {
      throw new Error("Creditor must be between 1 and 120 characters");
    }
    if (input.amount_cents <= 0) {
      throw new Error("Debt amount must be greater than zero");
    }
    const now = new Date().toISOString();
    const debt: Debt = {
      id: newId(),
      creditor,
      amount_cents: input.amount_cents,
      due_date: input.due_date,
      paid_at: null,
      created_at: now,
      updated_at: now,
    };
    const current = await this.listDebts();
    localStorage.setItem(DEBTS_STORAGE_KEY, JSON.stringify([debt, ...current]));
    return debt;
  },

  async markDebtPaid(debtId: string) {
    const debts = await this.listDebts();
    const now = new Date().toISOString();
    let updated: Debt | null = null;
    const next = debts.map((debt) => {
      if (debt.id !== debtId) return debt;
      const candidate: Debt = {
        ...debt,
        paid_at: debt.paid_at ?? now,
        updated_at: now,
      };
      updated = candidate;
      return candidate;
    });
    if (!updated) throw new Error(`not found: debt ${debtId}`);
    localStorage.setItem(DEBTS_STORAGE_KEY, JSON.stringify(next));
    return updated;
  },

  async deleteDebt(debtId: string) {
    const debts = await this.listDebts();
    const next = debts.filter((debt) => debt.id !== debtId);
    localStorage.setItem(DEBTS_STORAGE_KEY, JSON.stringify(next));
    return next.length !== debts.length;
  },
};
