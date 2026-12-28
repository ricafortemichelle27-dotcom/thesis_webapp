export const TEST_EVENT_PREFIX = "[TEST]";

/**
 * Returns true when an event is tagged as an always-open temporary testing event.
 */
export function isAlwaysOpenTestEvent(event) {
    const title = String(event?.event_name || event?.name || event?.title || "").trim();
    return title.startsWith(TEST_EVENT_PREFIX);
}

