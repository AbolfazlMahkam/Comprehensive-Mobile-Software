use tauri::State;

use crate::db::models::{CreateInstallmentInput, InstallmentPlan};
use crate::AppState;

type CommandResult<T> = Result<T, String>;

#[tauri::command]
pub fn list_installments(state: State<'_, AppState>) -> CommandResult<Vec<InstallmentPlan>> {
    state
        .database
        .list_installments()
        .map_err(|err| err.to_string())
}

#[tauri::command]
pub fn create_installment(
    state: State<'_, AppState>,
    input: CreateInstallmentInput,
) -> CommandResult<InstallmentPlan> {
    state
        .database
        .create_installment(input)
        .map_err(|err| err.to_string())
}

#[tauri::command]
pub fn mark_installment_paid(
    state: State<'_, AppState>,
    entry_id: &str,
) -> CommandResult<InstallmentPlan> {
    state
        .database
        .mark_installment_paid(entry_id)
        .map_err(|err| err.to_string())
}

#[tauri::command]
pub fn delete_installment(
    state: State<'_, AppState>,
    plan_id: &str,
) -> CommandResult<bool> {
    state
        .database
        .delete_installment(plan_id)
        .map_err(|err| err.to_string())
}

#[tauri::command]
pub fn list_debts(state: State<'_, AppState>) -> CommandResult<Vec<crate::db::models::Debt>> {
    state.database.list_debts().map_err(|err| err.to_string())
}

#[tauri::command]
pub fn create_debt(
    state: State<'_, AppState>,
    input: crate::db::models::CreateDebtInput,
) -> CommandResult<crate::db::models::Debt> {
    state.database.create_debt(input).map_err(|err| err.to_string())
}

#[tauri::command]
pub fn mark_debt_paid(
    state: State<'_, AppState>,
    debt_id: &str,
) -> CommandResult<crate::db::models::Debt> {
    state.database.mark_debt_paid(debt_id).map_err(|err| err.to_string())
}

#[tauri::command]
pub fn delete_debt(state: State<'_, AppState>, debt_id: &str) -> CommandResult<bool> {
    state.database.delete_debt(debt_id).map_err(|err| err.to_string())
}
