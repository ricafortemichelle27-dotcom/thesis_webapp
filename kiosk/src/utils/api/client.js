export function isDesktopRuntime() {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || window.location?.hostname === "tauri.localhost")
  );
}

const DEFAULT_API_HOST = isDesktopRuntime()
  ? "127.0.0.1"
  : typeof window !== "undefined" && window.location?.hostname
    ? window.location.hostname
    : "localhost";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || `http://${DEFAULT_API_HOST}:5000`
).replace(/\/$/, "");

export function apiUrl(path) {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function assetUrl(path) {
  if (!path || typeof path !== "string") return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return apiUrl(path);
}
