import type { CreateDebtInput, CreateInstallmentInput, Debt, InstallmentPlan } from "./types";

/**
 * Local storage boundary used by the UI. Backed by SQLite through Tauri
 * commands; a future sync engine can sit on top without changing callers.
 */
export interface LocalStore {
  listInstallments(): Promise<InstallmentPlan[]>;
  createInstallment(input: CreateInstallmentInput): Promise<InstallmentPlan>;
  markInstallmentPaid(entryId: string): Promise<InstallmentPlan>;
  deleteInstallment(planId: string): Promise<boolean>;
  listDebts(): Promise<Debt[]>;
  createDebt(input: CreateDebtInput): Promise<Debt>;
  markDebtPaid(debtId: string): Promise<Debt>;
  deleteDebt(debtId: string): Promise<boolean>;
}
