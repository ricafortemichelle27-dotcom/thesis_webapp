const MAX_JSON_ENTRIES = 200;
const MAX_PDF_ENTRIES = 20;

const jsonCache = new Map();
const inFlight = new Map();
const pdfCache = new Map();

function pruneOldestIfFull(map, maxSize) {
    if (map.size < maxSize) return;
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) {
        map.delete(oldestKey);
    }
}

/**
 * Invalidate cached JSON responses matching a live-update topic (or all on "*"),
 * and clear cached PDF buffers when event data changes.
 */
export function invalidateCacheByTopic(topic) {
    if (!topic) return;

    if (topic === "*") {
        jsonCache.clear();
        pdfCache.clear();
        return;
    }

    for (const [key, entry] of jsonCache.entries()) {
        if (entry.topics.has(topic)) {
            jsonCache.delete(key);
        }
    }

    if (topic === "events") {
        pdfCache.clear();
    }
}

/** Read a fresh cached PDF buffer entry if present. */
export function getCachedPdf(key) {
    const entry = pdfCache.get(key);
    if (!entry) return null;
    if (Date.now() >= entry.expiresAt) {
        pdfCache.delete(key);
        return null;
    }
    return entry;
}

/** Store a PDF buffer in memory with a bounded LRU-like cap and TTL. */
export function setCachedPdf(key, { bytes, safeName }, ttlMs = 300_000) {
    pruneOldestIfFull(pdfCache, MAX_PDF_ENTRIES);
    pdfCache.set(key, {
        bytes,
        safeName,
        expiresAt: Date.now() + ttlMs,
    });
}

/**
 * Express middleware that caches successful GET JSON responses in memory,
 * deduplicates concurrent identical GET requests, and attaches X-Cache headers.
 */
export function cacheJsonResponse({ ttlMs = 60_000, topics = [] } = {}) {
    const topicSet = new Set(topics);

    return async (req, res, next) => {
        if (req.method !== "GET") {
            next();
            return;
        }

        const key = req.originalUrl || req.url;
        const cached = jsonCache.get(key);
        if (cached) {
            if (Date.now() < cached.expiresAt) {
                res.set("X-Cache", "HIT");
                res.status(cached.status).json(cached.body);
                return;
            }
            jsonCache.delete(key);
        }

        const existingFlight = inFlight.get(key);
        if (existingFlight) {
            try {
                const payload = await existingFlight;
                if (payload && !res.headersSent) {
                    res.set("X-Cache", "HIT");
                    res.status(payload.status).json(payload.body);
                    return;
                }
            } catch {
                // Fall through and let this request execute normally.
            }
        }

        let resolveFlight;
        let settled = false;
        const settleFlight = (value = null) => {
            if (settled) return;
            settled = true;
            if (inFlight.get(key) === flightPromise) {
                inFlight.delete(key);
            }
            resolveFlight(value);
        };

        const flightPromise = new Promise((resolve) => {
            resolveFlight = resolve;
        });
        inFlight.set(key, flightPromise);

        const cleanup = () => settleFlight(null);
        res.once("finish", cleanup);
        res.once("close", cleanup);

        const originalJson = res.json.bind(res);
        res.json = (body) => {
            const status = res.statusCode || 200;
            if (status >= 200 && status < 300) {
                pruneOldestIfFull(jsonCache, MAX_JSON_ENTRIES);
                jsonCache.set(key, {
                    status,
                    body,
                    topics: topicSet,
                    expiresAt: Date.now() + ttlMs,
                });
                res.set("X-Cache", "MISS");
                settleFlight({ status, body });
            } else {
                settleFlight(null);
            }
            return originalJson(body);
        };

        next();
    };
}
