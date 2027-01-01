const STORAGE_PREFIX = "wis_api_cache:";
const memoryCache = new Map();
const inFlightRequests = new Map();

function readFromSessionStorage(url) {
  if (typeof window === "undefined" || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${url}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Date.now() >= Number(parsed.expiresAt || 0)) {
      window.sessionStorage.removeItem(`${STORAGE_PREFIX}${url}`);
      return null;
    }
    return {
      data: parsed.data,
      topics: Array.isArray(parsed.topics) ? parsed.topics : [],
      expiresAt: Number(parsed.expiresAt),
    };
  } catch {
    return null;
  }
}

function writeToSessionStorage(url, entry) {
  if (typeof window === "undefined" || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(
      `${STORAGE_PREFIX}${url}`,
      JSON.stringify({
        data: entry.data,
        topics: entry.topics,
        expiresAt: entry.expiresAt,
      })
    );
  } catch {
    // Ignore quota or storage restriction errors cleanly.
  }
}

function removeFromSessionStorage(url) {
  if (typeof window === "undefined" || !window.sessionStorage) return;
  try {
    window.sessionStorage.removeItem(`${STORAGE_PREFIX}${url}`);
  } catch {
    // Ignore storage errors.
  }
}

/** Synchronously return fresh cached JSON for a URL (checks memory then sessionStorage). */
export function getCachedJson(url) {
  if (!url) return null;

  const memEntry = memoryCache.get(url);
  if (memEntry) {
    if (Date.now() < memEntry.expiresAt) {
      return memEntry.data;
    }
    memoryCache.delete(url);
    removeFromSessionStorage(url);
    return null;
  }

  const stored = readFromSessionStorage(url);
  if (stored) {
    memoryCache.set(url, stored);
    return stored.data;
  }

  return null;
}

const DEFAULT_TRANSIENT_MESSAGE =
  "The server is waking up or temporarily unavailable. Please try again in a moment.";
const RETRY_DELAYS_MS = [1500, 3000, 5000];

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Safely parse a fetch Response as JSON, converting HTML cold-start/error pages
 * (e.g. Render 502/503/504 responses) into friendly Error messages.
 */
export async function parseJsonResponse(
  response,
  fallbackMessage = DEFAULT_TRANSIENT_MESSAGE
) {
  const rawText = await response.text();
  let data = {};

  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      const error = new Error(fallbackMessage);
      error.status = response.status;
      error.isTransientHtml = true;
      throw error;
    }
  }

  if (!response.ok) {
    const message =
      data?.message ||
      (response.status >= 502 && response.status <= 504
        ? fallbackMessage
        : `Request failed (${response.status})`);
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

/**
 * Fetch JSON with fresh memory/sessionStorage caching, concurrent request deduplication,
 * and automatic retries during transient Render cold-start/502-504 responses.
 * Pass `force: true` to bypass cache while still sharing any active in-flight refresh.
 */
export async function fetchCachedJson(
  url,
  { topics = [], ttlMs = 60_000, force = false, fetchOptions } = {}
) {
  if (!force) {
    const cached = getCachedJson(url);
    if (cached !== null) {
      return cached;
    }
  }

  if (inFlightRequests.has(url)) {
    return inFlightRequests.get(url);
  }

  const requestPromise = (async () => {
    let lastError;
    let data;

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
      try {
        const response = await fetch(url, fetchOptions);
        data = await parseJsonResponse(response);
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
        const isAbort = error?.name === "AbortError";
        const isRetryable =
          !isAbort &&
          (error?.isTransientHtml ||
            [502, 503, 504].includes(error?.status) ||
            error?.name === "TypeError");

        if (!isRetryable || attempt >= RETRY_DELAYS_MS.length) {
          throw error?.isTransientHtml || [502, 503, 504].includes(error?.status)
            ? new Error(DEFAULT_TRANSIENT_MESSAGE)
            : error;
        }

        await wait(RETRY_DELAYS_MS[attempt]);
      }
    }

    if (lastError) {
      throw lastError;
    }

    const entry = {
      data,
      topics: Array.isArray(topics) ? topics.filter(Boolean) : [],
      expiresAt: Date.now() + ttlMs,
    };
    memoryCache.set(url, entry);
    writeToSessionStorage(url, entry);
    return data;
  })().finally(() => {
    inFlightRequests.delete(url);
  });

  inFlightRequests.set(url, requestPromise);
  return requestPromise;
}

/** Invalidate all cached entries tagged with any of the provided topics (or all on "*"). */
export function invalidateCacheTopics(topics = []) {
  const topicList = Array.isArray(topics) ? topics.filter(Boolean) : [topics].filter(Boolean);
  if (topicList.length === 0) return;

  if (topicList.includes("*")) {
    clearApiCache();
    return;
  }

  const targetSet = new Set(topicList);
  for (const [url, entry] of memoryCache.entries()) {
    if (entry.topics.some((t) => targetSet.has(t))) {
      memoryCache.delete(url);
      removeFromSessionStorage(url);
    }
  }

  if (typeof window !== "undefined" && window.sessionStorage) {
    try {
      const keysToDelete = [];
      for (let i = 0; i < window.sessionStorage.length; i += 1) {
        const storageKey = window.sessionStorage.key(i);
        if (!storageKey || !storageKey.startsWith(STORAGE_PREFIX)) continue;
        try {
          const parsed = JSON.parse(window.sessionStorage.getItem(storageKey));
          const entryTopics = Array.isArray(parsed?.topics) ? parsed.topics : [];
          if (entryTopics.some((t) => targetSet.has(t))) {
            keysToDelete.push(storageKey);
          }
        } catch {
          keysToDelete.push(storageKey);
        }
      }
      for (const key of keysToDelete) {
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors.
    }
  }
}

/** Clear all memory and sessionStorage API cache entries (e.g., on logout). */
export function clearApiCache() {
  memoryCache.clear();
  if (typeof window !== "undefined" && window.sessionStorage) {
    try {
      const keysToDelete = [];
      for (let i = 0; i < window.sessionStorage.length; i += 1) {
        const storageKey = window.sessionStorage.key(i);
        if (storageKey && storageKey.startsWith(STORAGE_PREFIX)) {
          keysToDelete.push(storageKey);
        }
      }
      for (const key of keysToDelete) {
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors.
    }
  }
}
