const STORAGE_PREFIX = "wis-kiosk-highlights:";
const memoryHighlights = new Map();

function readStoredImages(eventId) {
  if (!eventId || typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${eventId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredImages(eventId, items) {
  if (!eventId || typeof window === "undefined") return;
  try {
    const serializable = items
      .filter((item) => item?.type === "image" && typeof item?.src === "string" && item.src.startsWith("data:"))
      .slice(-20);
    window.sessionStorage.setItem(`${STORAGE_PREFIX}${eventId}`, JSON.stringify(serializable));
  } catch {
    // Ignore sessionStorage quota errors; in-memory copy remains available.
  }
}

/**
 * Return consented photobooth highlights captured for an event during this kiosk session.
 */
export function getConsentedHighlights(eventId) {
  const key = String(eventId || "");
  if (!key) return [];
  if (memoryHighlights.has(key)) {
    return memoryHighlights.get(key);
  }
  const restored = readStoredImages(key);
  if (restored.length > 0) {
    memoryHighlights.set(key, restored);
  }
  return restored;
}

/**
 * Append a newly consented photo or Boomerang capture to the event's highlights.
 */
export function addConsentedHighlight(eventId, item) {
  const key = String(eventId || "");
  if (!key || !item?.src) return [];
  const current = getConsentedHighlights(key);
  const next = [
    ...current,
    {
      id: `${Date.now()}-${Math.round(Math.random() * 1e6)}`,
      src: item.src,
      type: item.type === "video" ? "video" : "image",
      label: item.label || "Event Highlight",
      status: "approved",
      eventId: key,
    },
  ];
  memoryHighlights.set(key, next);
  writeStoredImages(key, next);
  return next;
}

/**
 * Convert a Blob to a base64 data URL so consented photos persist across route navigation.
 */
export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Unable to prepare captured media."));
    reader.readAsDataURL(blob);
  });
}
