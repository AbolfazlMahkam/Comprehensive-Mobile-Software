import type { InstallmentPlan } from "../db/types";

/**
 * Contract for the future standalone Rust (Axum + PostgreSQL) backend.
 * No HTTP client or sync implementation exists yet: the app is offline-first
 * and writes to the local SQLite database and its sync_outbox journal.
 */
export interface RemoteApiClient {
  readonly baseUrl: string;
  /** Expected future endpoint: POST /api/sync/installments */
  pushInstallment(plan: InstallmentPlan): Promise<{ remoteId: string }>;
  /** Expected future endpoint: POST /api/sync/installments/:id/payments */
  pushPayment(entryId: string): Promise<void>;
  /** Expected future endpoint: GET /api/sync/installments?since=... */
  pullInstallments(since: string | null): Promise<InstallmentPlan[]>;
}

export interface SyncConfig {
  enabled: boolean;
  baseUrl: string | null;
}

export const syncConfig: SyncConfig = {
  enabled: false,
  baseUrl: null,
};
