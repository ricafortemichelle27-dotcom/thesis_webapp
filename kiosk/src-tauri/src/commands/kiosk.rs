use serde::Serialize;
use tauri::WebviewWindow;

use crate::services::runtime::{get_service_status, ServiceStatus};
use crate::services::window::{exit_window_fullscreen, toggle_window_fullscreen};

#[derive(Debug, Clone, Serialize)]
pub struct DesktopStatus {
    pub is_fullscreen: bool,
    pub services: ServiceStatus,
}

#[tauri::command]
pub fn get_desktop_status(window: WebviewWindow) -> DesktopStatus {
    let is_fullscreen = window.is_fullscreen().unwrap_or(false);
    DesktopStatus {
        is_fullscreen,
        services: get_service_status(),
    }
}

#[tauri::command]
pub fn toggle_fullscreen(window: WebviewWindow) -> Result<bool, String> {
    toggle_window_fullscreen(&window)
}

#[tauri::command]
pub fn exit_fullscreen(window: WebviewWindow) -> Result<bool, String> {
    exit_window_fullscreen(&window)
}
