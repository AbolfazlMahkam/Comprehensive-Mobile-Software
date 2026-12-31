use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstallmentEntry {
    pub id: String,
    pub installment_id: String,
    pub sequence: i64,
    pub due_date: String,
    pub amount_cents: i64,
    pub paid_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstallmentPlan {
    pub id: String,
    pub title: String,
    pub total_debt_cents: i64,
    pub installment_amount_cents: i64,
    pub count: i64,
    pub first_due_date: String,
    pub created_at: String,
    pub updated_at: String,
    pub entries: Vec<InstallmentEntry>,
    pub paid_cents: i64,
    pub outstanding_cents: i64,
    pub next_due_date: Option<String>,
    pub next_amount_cents: Option<i64>,
}

#[derive(Debug, Deserialize)]
pub struct CreateInstallmentInput {
    pub title: String,
    pub total_debt_cents: i64,
    pub count: i64,
    pub installment_amount_cents: i64,
    pub first_due_date: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Debt {
    pub id: String,
    pub creditor: String,
    pub amount_cents: i64,
    pub due_date: String,
    pub paid_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateDebtInput {
    pub creditor: String,
    pub amount_cents: i64,
    pub due_date: String,
}
