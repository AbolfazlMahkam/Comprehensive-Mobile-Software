import { invoke } from "@tauri-apps/api/core";
import type { LocalStore } from "./store";
import type { CreateDebtInput, CreateInstallmentInput } from "./types";

/** Argument names match the `#[tauri::command]` parameters in `src-tauri/src/commands.rs`. */
export const tauriLocalStore: LocalStore = {
  listInstallments: () => invoke("list_installments"),
  createInstallment: (input: CreateInstallmentInput) =>
    invoke("create_installment", { input }),
  markInstallmentPaid: (entryId: string) =>
    invoke("mark_installment_paid", { entry_id: entryId }),
  deleteInstallment: (planId: string) =>
    invoke("delete_installment", { plan_id: planId }),
  listDebts: () => invoke("list_debts"),
  createDebt: (input: CreateDebtInput) => invoke("create_debt", { input }),
  markDebtPaid: (debtId: string) =>
    invoke("mark_debt_paid", { debt_id: debtId }),
  deleteDebt: (debtId: string) => invoke("delete_debt", { debt_id: debtId }),
};
