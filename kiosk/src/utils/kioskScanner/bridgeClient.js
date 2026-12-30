import { isDesktopRuntime } from "../api/client.js";

export const BRIDGE_BASE_URL = (
  import.meta.env.VITE_KIOSK_BRIDGE_URL ||
  (isDesktopRuntime() ? "http://127.0.0.1:5182" : "/kiosk-bridge")
).replace(/\/$/, "");

async function requestBridge(path, options = {}) {
  const response = await fetch(`${BRIDGE_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || data.error || "Kiosk fingerprint service request failed.");
  }
  return data;
}

export function startKioskEnrollment(profile, fingerPosition = 2) {
  return requestBridge("/api/enrollments", {
    method: "POST",
    body: JSON.stringify({ profile, fingerPosition }),
  });
}

export function getKioskEnrollment(sessionId) {
  return requestBridge(`/api/enrollments/${encodeURIComponent(sessionId)}`);
}

export function cancelKioskEnrollment(sessionId) {
  return requestBridge(`/api/enrollments/${encodeURIComponent(sessionId)}/cancel`, {
    method: "POST",
  });
}

export function startKioskAttendanceScan(eventId, attendanceMode, options = {}) {
  const payload = { eventId: Number(eventId), attendanceMode };
  if (options.background === true) {
    payload.background = true;
  }
  return requestBridge("/api/attendance-scans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getKioskAttendanceScan(sessionId) {
  return requestBridge(`/api/attendance-scans/${encodeURIComponent(sessionId)}`);
}

export function cancelKioskAttendanceScan(sessionId) {
  return requestBridge(`/api/attendance-scans/${encodeURIComponent(sessionId)}/cancel`, {
    method: "POST",
  });
}
