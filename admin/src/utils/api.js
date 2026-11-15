const defaultApiHost =
  typeof window !== "undefined" && window.location?.hostname
    ? window.location.hostname
    : "localhost";
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || `http://${defaultApiHost}:5000`
).replace(/\/$/, "");

export const apiUrl = (path) => `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

export const apiBaseUrl = API_BASE_URL;
