-- Offline-first installment plans and their monthly schedule.
-- Amounts are stored as integer cents (minor units) to avoid rounding drift.

CREATE TABLE IF NOT EXISTS installments (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  total_debt_cents INTEGER NOT NULL CHECK (total_debt_cents > 0),
  installment_amount_cents INTEGER NOT NULL CHECK (installment_amount_cents > 0),
  count INTEGER NOT NULL CHECK (count > 0),
  first_due_date TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS installment_entries (
  id TEXT PRIMARY KEY,
  installment_id TEXT NOT NULL REFERENCES installments (id) ON DELETE CASCADE,
  sequence INTEGER NOT NULL,
  due_date TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  paid_at TEXT,
  UNIQUE (installment_id, sequence)
);

CREATE INDEX IF NOT EXISTS idx_entries_installment_due
  ON installment_entries (installment_id, due_date);

-- Append-only local journal reserved for a future remote sync engine.
CREATE TABLE IF NOT EXISTS sync_outbox (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  created_at TEXT NOT NULL,
  attempted_at TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT
);
