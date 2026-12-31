pub mod error;
pub mod models;

use std::path::Path;
use std::sync::Mutex;

use chrono::{SecondsFormat, Utc};
use rusqlite::{Connection, OptionalExtension, Row, params};
use uuid::Uuid;

use error::DbError;
use models::{CreateDebtInput, CreateInstallmentInput, Debt, InstallmentEntry, InstallmentPlan};

const MIGRATIONS: &[(&str, &str)] = &[
    ("0001_installments", include_str!("migrations/0001_installments.sql")),
    ("0002_debts", include_str!("migrations/0002_debts.sql")),
];

const PLAN_COLUMNS: &str =
    "id, title, total_debt_cents, installment_amount_cents, count, first_due_date, created_at, updated_at";

/// Offline SQLite store for installment plans and their payment schedule.
/// All mutations are journaled in `sync_outbox` so a future Axum/PostgreSQL
/// backend can replicate them without changing the local data layer.
pub struct LocalDatabase {
    conn: Mutex<Connection>,
}

fn now_rfc3339() -> String {
    Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true)
}

fn is_leap_year(year: i64) -> bool {
    (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}

fn days_in_month(year: i64, month: i64) -> i64 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if is_leap_year(year) {
                29
            } else {
                28
            }
        }
        _ => 0,
    }
}

fn parse_date(value: &str) -> Result<(i64, i64, i64), DbError> {
    let bytes = value.as_bytes();
    if bytes.len() != 10
        || bytes[4] != b'-'
        || bytes[7] != b'-'
        || !bytes[..4].iter().all(u8::is_ascii_digit)
        || !bytes[5..7].iter().all(u8::is_ascii_digit)
        || !bytes[8..10].iter().all(u8::is_ascii_digit)
    {
        return Err(DbError::Validation(
            "First installment date must be YYYY-MM-DD".into(),
        ));
    }
    let year: i64 = value[0..4].parse().unwrap_or(0);
    let month: i64 = value[5..7].parse().unwrap_or(0);
    let day: i64 = value[8..10].parse().unwrap_or(0);
    if !(1..=12).contains(&month) || day < 1 || day > days_in_month(year, month) {
        return Err(DbError::Validation("Invalid calendar date".into()));
    }
    Ok((year, month, day))
}

/// Adds `months` to a YYYY-MM-DD date, keeping the original day-of-month and
/// clamping only when the target month is shorter (e.g. the 31st -> Feb 28/29).
fn add_months_clamped(date: &str, months: i64) -> Result<String, DbError> {
    let (year, month, day) = parse_date(date)?;
    let total = year * 12 + (month - 1) + months;
    if total < 0 {
        return Err(DbError::Validation("Date out of range".into()));
    }
    let target_year = total / 12;
    let target_month = (total % 12) + 1;
    let target_day = day.min(days_in_month(target_year, target_month));
    Ok(format!("{target_year:04}-{target_month:02}-{target_day:02}"))
}

fn validate_input(input: &CreateInstallmentInput) -> Result<(String, i64, i64), DbError> {
    let title = input.title.trim().to_owned();
    if title.is_empty() || title.len() > 120 {
        return Err(DbError::Validation(
            "Title must be between 1 and 120 characters".into(),
        ));
    }
    if input.total_debt_cents <= 0 {
        return Err(DbError::Validation("Total debt must be greater than zero".into()));
    }
    if !(1..=240).contains(&input.count) {
        return Err(DbError::Validation(
            "Number of installments must be between 1 and 240".into(),
        ));
    }
    if input.installment_amount_cents <= 0 {
        return Err(DbError::Validation(
            "Installment amount must be greater than zero".into(),
        ));
    }
    parse_date(&input.first_due_date)?;

    let amount = if input.count == 1 {
        input.total_debt_cents
    } else {
        input.installment_amount_cents
    };
    let last_cents = input.total_debt_cents as i128 - amount as i128 * (input.count as i128 - 1);
    if last_cents <= 0 {
        return Err(DbError::Validation(
            "Each installment amount is too large for the total debt".into(),
        ));
    }
    Ok((title, amount, last_cents as i64))
}

fn entry_from_row(row: &Row<'_>) -> rusqlite::Result<InstallmentEntry> {
    Ok(InstallmentEntry {
        id: row.get(0)?,
        installment_id: row.get(1)?,
        sequence: row.get(2)?,
        due_date: row.get(3)?,
        amount_cents: row.get(4)?,
        paid_at: row.get(5)?,
    })
}

fn plan_from_row(row: &Row<'_>) -> rusqlite::Result<InstallmentPlan> {
    Ok(InstallmentPlan {
        id: row.get(0)?,
        title: row.get(1)?,
        total_debt_cents: row.get(2)?,
        installment_amount_cents: row.get(3)?,
        count: row.get(4)?,
        first_due_date: row.get(5)?,
        created_at: row.get(6)?,
        updated_at: row.get(7)?,
        entries: Vec::new(),
        paid_cents: 0,
        outstanding_cents: 0,
        next_due_date: None,
        next_amount_cents: None,
    })
}

fn load_entries(conn: &Connection, plan_id: &str) -> Result<Vec<InstallmentEntry>, DbError> {
    let mut stmt = conn.prepare(
        "SELECT id, installment_id, sequence, due_date, amount_cents, paid_at
         FROM installment_entries
         WHERE installment_id = ?1
         ORDER BY sequence ASC",
    )?;
    let rows = stmt.query_map(params![plan_id], entry_from_row)?;
    let mut entries = Vec::new();
    for row in rows {
        entries.push(row?);
    }
    Ok(entries)
}

fn decorate(conn: &Connection, mut plan: InstallmentPlan) -> Result<InstallmentPlan, DbError> {
    let entries = load_entries(conn, &plan.id)?;
    let mut paid_cents = 0_i64;
    let mut outstanding_cents = 0_i64;
    let mut next_due_date: Option<String> = None;
    let mut next_amount_cents: Option<i64> = None;

    for entry in &entries {
        if entry.paid_at.is_some() {
            paid_cents += entry.amount_cents;
        } else {
            outstanding_cents += entry.amount_cents;
            if next_due_date.is_none() {
                next_due_date = Some(entry.due_date.clone());
                next_amount_cents = Some(entry.amount_cents);
            }
        }
    }
    plan.entries = entries;
    plan.paid_cents = paid_cents;
    plan.outstanding_cents = outstanding_cents;
    plan.next_due_date = next_due_date;
    plan.next_amount_cents = next_amount_cents;
    Ok(plan)
}

fn insert_outbox(
    conn: &Connection,
    entity_type: &str,
    entity_id: &str,
    operation: &str,
    payload: serde_json::Value,
    now: &str,
) -> Result<(), DbError> {
    conn.execute(
        "INSERT INTO sync_outbox (entity_type, entity_id, operation, payload, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)",
        params![entity_type, entity_id, operation, payload.to_string(), now],
    )?;
    Ok(())
}

impl LocalDatabase {
    pub fn open(data_dir: &Path) -> Result<Self, DbError> {
        std::fs::create_dir_all(data_dir)?;
        let conn = Connection::open(data_dir.join("mah.sqlite"))?;
        conn.execute_batch(
            "PRAGMA journal_mode = WAL;
             PRAGMA foreign_keys = ON;
             PRAGMA busy_timeout = 5000;",
        )?;

        let db = Self {
            conn: Mutex::new(conn),
        };
        db.run_migrations()?;
        Ok(db)
    }

    fn run_migrations(&self) -> Result<(), DbError> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS schema_migrations (
               version TEXT PRIMARY KEY,
               applied_at TEXT NOT NULL
             );",
        )?;

        for &(version, sql) in MIGRATIONS {
            let applied: Option<String> = conn
                .query_row(
                    "SELECT version FROM schema_migrations WHERE version = ?1",
                    params![version],
                    |row| row.get(0),
                )
                .optional()?;
            if applied.is_none() {
                conn.execute_batch(sql)?;
                conn.execute(
                    "INSERT INTO schema_migrations (version, applied_at) VALUES (?1, ?2)",
                    params![version, now_rfc3339()],
                )?;
            }
        }
        Ok(())
    }

    pub fn list_installments(&self) -> Result<Vec<InstallmentPlan>, DbError> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let sql = format!("SELECT {PLAN_COLUMNS} FROM installments ORDER BY created_at DESC");
        let mut stmt = conn.prepare(sql.as_str())?;
        let rows = stmt.query_map([], plan_from_row)?;
        let mut plans = Vec::new();
        for row in rows {
            plans.push(decorate(&conn, row?)?);
        }
        Ok(plans)
    }

    pub fn create_installment(
        &self,
        input: CreateInstallmentInput,
    ) -> Result<InstallmentPlan, DbError> {
        let (title, amount_cents, last_cents) = validate_input(&input)?;
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let now = now_rfc3339();
        let plan_id = Uuid::new_v4().to_string();

        tx.execute(
            "INSERT INTO installments
               (id, title, total_debt_cents, installment_amount_cents, count, first_due_date, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                plan_id,
                title,
                input.total_debt_cents,
                amount_cents,
                input.count,
                input.first_due_date,
                now,
                now
            ],
        )?;

        for sequence in 1..=input.count {
            let due_date = add_months_clamped(&input.first_due_date, sequence - 1)?;
            let entry_amount = if sequence == input.count {
                last_cents
            } else {
                amount_cents
            };
            tx.execute(
                "INSERT INTO installment_entries
                   (id, installment_id, sequence, due_date, amount_cents, paid_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, NULL)",
                params![
                    Uuid::new_v4().to_string(),
                    plan_id,
                    sequence,
                    due_date,
                    entry_amount
                ],
            )?;
        }

        insert_outbox(
            &tx,
            "installment",
            &plan_id,
            "create",
            serde_json::json!({
                "title": title,
                "total_debt_cents": input.total_debt_cents,
                "count": input.count,
                "installment_amount_cents": amount_cents,
                "first_due_date": input.first_due_date,
            }),
            &now,
        )?;
        tx.commit()?;

        let sql = format!("SELECT {PLAN_COLUMNS} FROM installments WHERE id = ?1");
        let plan = conn.query_row(sql.as_str(), params![plan_id], plan_from_row)?;
        decorate(&conn, plan)
    }

    pub fn mark_installment_paid(&self, entry_id: &str) -> Result<InstallmentPlan, DbError> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let (plan_id, already_paid): (String, Option<String>) = tx
            .query_row(
                "SELECT installment_id, paid_at FROM installment_entries WHERE id = ?1",
                params![entry_id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .optional()?
            .ok_or_else(|| DbError::NotFound(format!("installment entry {entry_id}")))?;

        if already_paid.is_none() {
            let now = now_rfc3339();
            tx.execute(
                "UPDATE installment_entries SET paid_at = ?2 WHERE id = ?1",
                params![entry_id, now],
            )?;
            tx.execute(
                "UPDATE installments SET updated_at = ?2 WHERE id = ?1",
                params![plan_id, now],
            )?;
            insert_outbox(
                &tx,
                "installment_entry",
                entry_id,
                "pay",
                serde_json::json!({ "paid_at": now }),
                &now,
            )?;
            tx.commit()?;
        } else {
            tx.commit()?;
        }

        let sql = format!("SELECT {PLAN_COLUMNS} FROM installments WHERE id = ?1");
        let plan = conn.query_row(sql.as_str(), params![plan_id], plan_from_row)?;
        decorate(&conn, plan)
    }

    pub fn delete_installment(&self, plan_id: &str) -> Result<bool, DbError> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let now = now_rfc3339();
        let changed = tx.execute(
            "DELETE FROM installments WHERE id = ?1",
            params![plan_id],
        )?;
        if changed > 0 {
            insert_outbox(
                &tx,
                "installment",
                plan_id,
                "delete",
                serde_json::json!({}),
                &now,
            )?;
        }
        tx.commit()?;
        Ok(changed > 0)
    }
}

fn debt_from_row(row: &Row<'_>) -> rusqlite::Result<Debt> {
    Ok(Debt {
        id: row.get(0)?,
        creditor: row.get(1)?,
        amount_cents: row.get(2)?,
        due_date: row.get(3)?,
        paid_at: row.get(4)?,
        created_at: row.get(5)?,
        updated_at: row.get(6)?,
    })
}

const DEBT_COLUMNS: &str = "id, creditor, amount_cents, due_date, paid_at, created_at, updated_at";

impl LocalDatabase {
    pub fn list_debts(&self) -> Result<Vec<Debt>, DbError> {
        let conn = self.conn.lock().expect("database mutex poisoned");
        let sql = format!("SELECT {DEBT_COLUMNS} FROM debts ORDER BY due_date ASC, created_at DESC");
        let mut stmt = conn.prepare(sql.as_str())?;
        let rows = stmt.query_map([], debt_from_row)?;
        let mut debts = Vec::new();
        for row in rows {
            debts.push(row?);
        }
        Ok(debts)
    }

    pub fn create_debt(&self, input: CreateDebtInput) -> Result<Debt, DbError> {
        let creditor = input.creditor.trim().to_owned();
        if creditor.is_empty() || creditor.len() > 120 {
            return Err(DbError::Validation(
                "Creditor must be between 1 and 120 characters".into(),
            ));
        }
        if input.amount_cents <= 0 {
            return Err(DbError::Validation("Debt amount must be greater than zero".into()));
        }
        parse_date(&input.due_date)?;

        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let now = now_rfc3339();
        let id = Uuid::new_v4().to_string();
        tx.execute(
            "INSERT INTO debts (id, creditor, amount_cents, due_date, paid_at, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, NULL, ?5, ?5)",
            params![id, creditor, input.amount_cents, input.due_date, now],
        )?;
        insert_outbox(
            &tx,
            "debt",
            &id,
            "create",
            serde_json::json!({
                "creditor": creditor,
                "amount_cents": input.amount_cents,
                "due_date": input.due_date,
            }),
            &now,
        )?;
        tx.commit()?;

        let sql = format!("SELECT {DEBT_COLUMNS} FROM debts WHERE id = ?1");
        Ok(conn.query_row(sql.as_str(), params![id], debt_from_row)?)
    }

    pub fn mark_debt_paid(&self, debt_id: &str) -> Result<Debt, DbError> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let now = now_rfc3339();
        let paid_at: Option<String> = tx
            .query_row(
                "SELECT paid_at FROM debts WHERE id = ?1",
                params![debt_id],
                |row| row.get(0),
            )
            .optional()?
            .ok_or_else(|| DbError::NotFound(format!("debt {debt_id}")))?;
        if paid_at.is_none() {
            tx.execute(
                "UPDATE debts SET paid_at = ?2, updated_at = ?2 WHERE id = ?1",
                params![debt_id, now],
            )?;
            insert_outbox(
                &tx,
                "debt",
                debt_id,
                "pay",
                serde_json::json!({ "paid_at": now }),
                &now,
            )?;
        }
        tx.commit()?;
        let sql = format!("SELECT {DEBT_COLUMNS} FROM debts WHERE id = ?1");
        Ok(conn.query_row(sql.as_str(), params![debt_id], debt_from_row)?)
    }

    pub fn delete_debt(&self, debt_id: &str) -> Result<bool, DbError> {
        let mut conn = self.conn.lock().expect("database mutex poisoned");
        let tx = conn.transaction()?;
        let now = now_rfc3339();
        let changed = tx.execute("DELETE FROM debts WHERE id = ?1", params![debt_id])?;
        if changed > 0 {
            insert_outbox(&tx, "debt", debt_id, "delete", serde_json::json!({}), &now)?;
        }
        tx.commit()?;
        Ok(changed > 0)
    }
}
