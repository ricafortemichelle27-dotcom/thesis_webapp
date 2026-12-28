const clients = new Set();
let nextSequence = 1;

/** Parse a comma-separated SSE topics query string into a filter Set, or null for all topics. */
export function parseTopics(rawTopics) {
    if (typeof rawTopics !== "string" || !rawTopics.trim()) {
        return null;
    }

    const list = rawTopics
        .split(",")
        .map((topic) => topic.trim())
        .filter(Boolean);

    return list.length > 0 ? new Set(list) : null;
}

/** Write a preformatted SSE frame safely to an active HTTP response stream. */
export function writeFrame(res, frame) {
    if (res.destroyed || res.writableEnded) {
        return false;
    }

    try {
        res.write(frame);
        return true;
    } catch {
        return false;
    }
}

export function getRegisteredClients() {
    return clients;
}

export function peekSequence() {
    return nextSequence;
}

export function allocateSequence() {
    return nextSequence++;
}
