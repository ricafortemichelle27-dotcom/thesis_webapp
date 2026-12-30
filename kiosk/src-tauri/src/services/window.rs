use tauri::{LogicalSize, WebviewWindow};

fn should_start_fullscreen() -> bool {
    if std::env::args().any(|arg| arg == "--fullscreen") {
        return true;
    }
    matches!(
        std::env::var("WIS_KIOSK_FULLSCREEN").as_deref(),
        Ok("1") | Ok("true") | Ok("TRUE") | Ok("yes") | Ok("YES")
    )
}

/// Applies portrait preview window mode by default on laptops, or borderless fullscreen
/// when launched with `--fullscreen` or `WIS_KIOSK_FULLSCREEN=1`.
pub fn apply_kiosk_fullscreen(window: &WebviewWindow) {
    let _ = window.set_always_on_top(false);
    let _ = window.set_skip_taskbar(false);

    if should_start_fullscreen() {
        let _ = window.set_decorations(false);
        let _ = window.set_fullscreen(true);
    } else {
        let _ = window.set_fullscreen(false);
        let _ = window.set_decorations(true);
        let _ = window.set_resizable(true);
        let _ = window.set_size(LogicalSize::new(480.0, 850.0));
        let _ = window.center();
    }

    let _ = window.set_focus();
}

/// Toggles fullscreen mode on the main kiosk window for maintenance while keeping taskbar visibility intact.
pub fn toggle_window_fullscreen(window: &WebviewWindow) -> Result<bool, String> {
    let currently_fullscreen = window
        .is_fullscreen()
        .map_err(|err| format!("Unable to read fullscreen state: {err}"))?;
    let next = !currently_fullscreen;
    window
        .set_decorations(false)
        .map_err(|err| format!("Unable to enforce borderless window: {err}"))?;
    let _ = window.set_always_on_top(false);
    let _ = window.set_skip_taskbar(false);
    window
        .set_fullscreen(next)
        .map_err(|err| format!("Unable to update fullscreen state: {err}"))?;
    Ok(next)
}

/// Exits fullscreen mode on the main kiosk window and returns `false`.
pub fn exit_window_fullscreen(window: &WebviewWindow) -> Result<bool, String> {
    window
        .set_fullscreen(false)
        .map_err(|err| format!("Unable to exit fullscreen: {err}"))?;
    let _ = window.set_always_on_top(false);
    let _ = window.set_skip_taskbar(false);
    Ok(false)
}
