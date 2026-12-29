import { invoke } from "@tauri-apps/api/core";
import type { LocalStore } from "./store";
import type { CreateInstallmentInput } from "./types";

/** Argument names match the `#[tauri::command]` parameters in `src-tauri/src/commands.rs`. */
export const tauriLocalStore: LocalStore = {
  listInstallments: () => invoke("list_installments"),
  createInstallment: (input: CreateInstallmentInput) =>
    invoke("create_installment", { input }),
  markInstallmentPaid: (entryId: string) =>
    invoke("mark_installment_paid", { entry_id: entryId }),
  deleteInstallment: (planId: string) =>
    invoke("delete_installment", { plan_id: planId }),
};
