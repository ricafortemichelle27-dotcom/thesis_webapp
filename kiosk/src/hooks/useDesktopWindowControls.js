import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { isDesktopRuntime } from "../utils/api/client.js";

/**
 * Enforces locked kiosk desktop interaction: disables browser context menus and binds
 * maintenance-only Ctrl+Shift+F11 fullscreen toggling when running in Tauri.
 */
export function useDesktopWindowControls() {
  useEffect(() => {
    if (!isDesktopRuntime()) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.ctrlKey && event.shiftKey && event.key === "F11") {
        event.preventDefault();
        void invoke("toggle_fullscreen").catch(() => {});
      }
    };

    const handleContextMenu = (event) => {
      event.preventDefault();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("contextmenu", handleContextMenu);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("contextmenu", handleContextMenu);
    };
  }, []);
}
