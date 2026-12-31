mod commands;
mod db;

use tauri::Manager;

use crate::db::LocalDatabase;

pub struct AppState {
    pub database: LocalDatabase,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            let database = LocalDatabase::open(&data_dir)?;
            app.manage(AppState { database });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_installments,
            commands::create_installment,
            commands::mark_installment_paid,
            commands::delete_installment,
            commands::list_debts,
            commands::create_debt,
            commands::mark_debt_paid,
            commands::delete_debt,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
