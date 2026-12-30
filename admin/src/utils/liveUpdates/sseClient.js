import { apiUrl } from "../api.js";
import { invalidateCacheTopics } from "../apiCache.js";

let sharedEventSource = null;
let hasOpenedOnce = false;
let disconnectedAfterOpen = false;
const subscribers = new Set();

function parseEventData(rawData) {
  if (!rawData) return null;
  try {
    return JSON.parse(rawData);
  } catch {
    return null;
  }
}

function notifySubscribers(payload) {
  if (payload?.topic) {
    invalidateCacheTopics([payload.topic]);
  }
  for (const subscriber of Array.from(subscribers)) {
    const topicSet = subscriber.topics;
    if (
      !topicSet ||
      topicSet.size === 0 ||
      topicSet.has("*") ||
      payload.topic === "*" ||
      topicSet.has(payload.topic)
    ) {
      try {
        subscriber.handler(payload);
      } catch (error) {
        console.error("Live update subscriber error:", error);
      }
    }
  }
}

function ensureEventSource() {
  if (typeof window === "undefined" || typeof EventSource === "undefined") {
    return;
  }

  if (sharedEventSource) {
    return;
  }

  hasOpenedOnce = false;
  disconnectedAfterOpen = false;

  const source = new EventSource(apiUrl("/api/live/stream"));
  sharedEventSource = source;

  source.onopen = () => {
    if (hasOpenedOnce && disconnectedAfterOpen) {
      disconnectedAfterOpen = false;
      notifySubscribers({
        type: "update",
        topic: "*",
        action: "reconnected",
        timestamp: new Date().toISOString(),
      });
    } else {
      hasOpenedOnce = true;
      disconnectedAfterOpen = false;
    }
  };

  source.addEventListener("update", (event) => {
    const payload = parseEventData(event.data);
    if (payload) {
      notifySubscribers(payload);
    }
  });

  source.onerror = () => {
    if (hasOpenedOnce) {
      disconnectedAfterOpen = true;
    }
  };
}

function teardownEventSourceIfIdle() {
  if (subscribers.size > 0 || !sharedEventSource) {
    return;
  }

  sharedEventSource.close();
  sharedEventSource = null;
  hasOpenedOnce = false;
  disconnectedAfterOpen = false;
}

/** Subscribe a callback to specific SSE live update topics with shared connection lifecycle. */
export function subscribeLiveUpdates(topics, handler) {
  const topicList = Array.isArray(topics) ? topics.filter(Boolean) : [];
  const subscriber = {
    topics: topicList.length > 0 ? new Set(topicList) : null,
    handler,
  };

  subscribers.add(subscriber);
  ensureEventSource();

  return () => {
    subscribers.delete(subscriber);
    teardownEventSourceIfIdle();
  };
}
