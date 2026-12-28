import { BRIDGE_BASE_URL } from "./bridgeClient.js";

const TERMINAL_SESSION_STATUSES = new Set(["complete", "failed", "cancelled"]);

export function subscribeKioskSession(kind, sessionId, { onUpdate, onError } = {}) {
  const segment = kind === "attendance" ? "attendance-scans" : "enrollments";
  const streamUrl = `${BRIDGE_BASE_URL}/api/${segment}/${encodeURIComponent(sessionId)}/stream`;
  const source = new EventSource(streamUrl);
  let closed = false;
  let consecutiveErrors = 0;

  const close = () => {
    if (closed) return;
    closed = true;
    source.close();
  };

  source.addEventListener("session", (event) => {
    if (closed) return;
    consecutiveErrors = 0;

    let payload = null;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (TERMINAL_SESSION_STATUSES.has(payload?.status)) {
      close();
    }
    onUpdate?.(payload);
  });

  source.onerror = () => {
    if (closed) return;
    consecutiveErrors += 1;

    if (source.readyState === EventSource.CLOSED || consecutiveErrors >= 2) {
      close();
      onError?.(new Error("Lost connection to kiosk fingerprint service."));
    }
  };

  return close;
}
