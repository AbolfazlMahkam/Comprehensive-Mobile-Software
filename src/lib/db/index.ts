import { browserLocalStore } from "./browserStore";
import type { LocalStore } from "./store";
import { tauriLocalStore } from "./tauriStore";
import type { CreateDebtInput, CreateInstallmentInput } from "./types";

/** True only inside the Tauri WebView, where Rust commands are available. */
export function isTauriRuntime(): boolean {
  if (typeof window === "undefined") return false;
  const internals = (
    window as Window & { __TAURI_INTERNALS__?: { invoke?: unknown } }
  ).__TAURI_INTERNALS__;
  return typeof internals?.invoke === "function";
}

function activeStore(): LocalStore {
  // Resolved per call so late Tauri IPC initialization on Android always uses
  // the SQLite-backed commands rather than the browser preview fallback.
  return isTauriRuntime() ? tauriLocalStore : browserLocalStore;
}

/**
 * SQLite via Tauri commands on Android; localStorage fallback when previewing
 * the frontend in an ordinary browser (`npm run dev` / `vite preview`).
 */
export const localStore: LocalStore = {
  listInstallments: () => activeStore().listInstallments(),
  createInstallment: (input: CreateInstallmentInput) =>
    activeStore().createInstallment(input),
  markInstallmentPaid: (entryId: string) =>
    activeStore().markInstallmentPaid(entryId),
  deleteInstallment: (planId: string) =>
    activeStore().deleteInstallment(planId),
  listDebts: () => activeStore().listDebts(),
  createDebt: (input: CreateDebtInput) => activeStore().createDebt(input),
  markDebtPaid: (debtId: string) => activeStore().markDebtPaid(debtId),
  deleteDebt: (debtId: string) => activeStore().deleteDebt(debtId),
};

export type { LocalStore } from "./store";
export { browserLocalStore } from "./browserStore";
export { tauriLocalStore } from "./tauriStore";
export type {
  CreateDebtInput,
  CreateInstallmentInput,
  Debt,
  InstallmentEntry,
  InstallmentPlan,
} from "./types";
