const defaultApiHost =
  typeof window !== "undefined" && window.location?.hostname
    ? window.location.hostname
    : "localhost";

function normalizeBaseUrl(raw) {
  const trimmed = String(raw || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

const configuredApiUrl = normalizeBaseUrl(import.meta.env.VITE_API_URL);
const API_BASE_URL =
  configuredApiUrl || (import.meta.env.DEV ? `http://${defaultApiHost}:5000` : "");

export const apiUrl = (path) => `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

export const apiBaseUrl = API_BASE_URL;
