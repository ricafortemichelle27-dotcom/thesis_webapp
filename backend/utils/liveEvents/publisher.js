import {
    allocateSequence,
    getRegisteredClients,
    writeFrame,
} from "./clientRegistry.js";
import { invalidateCacheByTopic } from "../responseCache.js";

/**
 * Broadcasts a database/state mutation notice to subscribed SSE clients.
 * Only lightweight metadata (topic, action, IDs) is sent; clients re-fetch
 * through their existing role-authorized endpoints.
 */
export function publishLiveUpdate(topic, payload = {}) {
    invalidateCacheByTopic(topic);

    const clients = getRegisteredClients();
    if (!topic || clients.size === 0) {
        return;
    }

    const event = {
        type: "update",
        seq: allocateSequence(),
        topic,
        timestamp: new Date().toISOString(),
        ...payload,
    };

    const frame = `id: ${event.seq}\nevent: update\ndata: ${JSON.stringify(event)}\n\n`;

    for (const client of clients) {
        if (client.topics && !client.topics.has(topic)) {
            continue;
        }

        if (!writeFrame(client.res, frame)) {
            client.cleanup();
        }
    }
}
