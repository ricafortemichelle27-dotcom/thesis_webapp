mod commands;
mod services;

use services::runtime::ManagedServices;
use tauri::{Manager, RunEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .manage(ManagedServices::default())
        .setup(|app| {
            app.state::<ManagedServices>().ensure_local_services();
            if let Some(window) = app.get_webview_window("main") {
                services::window::apply_kiosk_fullscreen(&window);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::kiosk::get_desktop_status,
            commands::kiosk::toggle_fullscreen,
            commands::kiosk::exit_fullscreen,
        ])
        .build(tauri::generate_context!())
        .expect("Failed to initialize WIS Event Kiosk desktop application");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            app_handle.state::<ManagedServices>().shutdown();
        }
    });
}
