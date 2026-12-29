import type { CreateInstallmentInput, InstallmentPlan } from "./types";

/**
 * Local storage boundary used by the UI. Backed by SQLite through Tauri
 * commands; a future sync engine can sit on top without changing callers.
 */
export interface LocalStore {
  listInstallments(): Promise<InstallmentPlan[]>;
  createInstallment(input: CreateInstallmentInput): Promise<InstallmentPlan>;
  markInstallmentPaid(entryId: string): Promise<InstallmentPlan>;
  deleteInstallment(planId: string): Promise<boolean>;
}
