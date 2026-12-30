import { randomUUID } from 'node:crypto';

export const TERMINAL_STATUSES = new Set(['complete', 'failed', 'cancelled']);

/** Project internal session state to its public HTTP/SSE payload shape. */
export function publicSession(session) {
    return {
        id: session.id,
        status: session.status,
        scanCount: session.scanCount,
        totalScans: session.totalScans || 3,
        message: session.message,
        ...(session.errorCode ? { errorCode: session.errorCode } : {}),
        ...(session.attendance ? { attendance: session.attendance } : {}),
        ...(session.status === 'failed' ? { error: session.error || session.message } : {}),
    };
}

function writeSseSession(response, session) {
    if (response.destroyed || response.writableEnded) return false;
    try {
        response.write(`event: session\ndata: ${JSON.stringify(publicSession(session))}\n\n`);
        return true;
    } catch {
        return false;
    }
}

function writeSseKeepalive(response) {
    if (response.destroyed || response.writableEnded) return false;
    try {
        response.write(': keepalive\n\n');
        return true;
    } catch {
        return false;
    }
}

/** Manage active fingerprint capture/identification sessions and SSE subscribers. */
export function createSessionManager() {
    const sessions = new Map();
    let activeSessionId = null;

    const notifySessionSubscribers = (session) => {
        if (!session.subscribers?.size) return;
        const terminal = TERMINAL_STATUSES.has(session.status);
        for (const subscriber of Array.from(session.subscribers)) {
            if (!writeSseSession(subscriber.response, session)) {
                subscriber.cleanup();
                continue;
            }
            if (terminal) {
                const closeTimer = setTimeout(() => subscriber.cleanup(), 500);
                closeTimer.unref?.();
            }
        }
    };

    const setSession = (session, status, message) => {
        session.status = status;
        session.message = message;
        session.updatedAt = Date.now();
        if (TERMINAL_STATUSES.has(status)) {
            session.profile = null;
            if (session.watchdog) clearInterval(session.watchdog);
            if (!session.cleanupScheduled) {
                session.cleanupScheduled = true;
                const cleanup = setTimeout(() => sessions.delete(session.id), 5 * 60 * 1000);
                cleanup.unref?.();
            }
        }
        notifySessionSubscribers(session);
    };

    const requestCancel = (session) => {
        if (!session || TERMINAL_STATUSES.has(session.status)) return;
        session.cancelRequested = true;
        setSession(session, 'cancelling', 'Stopping the reader and clearing the unsaved scans…');
        if (session.catalogueSent && session.child && !session.child.stdin.destroyed) {
            session.child.stdin.write('CANCEL\n');
        }
    };

    const startManagedSession = (extraFields, runner) => {
        const id = randomUUID();
        const session = {
            id,
            status: 'starting',
            scanCount: 0,
            message: 'Starting the ZK9500 reader…',
            updatedAt: Date.now(),
            lastPollAt: Date.now(),
            cancelRequested: false,
            subscribers: new Set(),
            ...extraFields,
        };
        sessions.set(id, session);
        activeSessionId = id;
        session.watchdog = setInterval(() => {
            if (session.subscribers.size > 0) {
                session.lastPollAt = Date.now();
            }
            if (session.background === true) {
                if (session.subscribers.size === 0 && Date.now() - session.lastPollAt > 15 * 1000) {
                    requestCancel(session);
                }
                return;
            }
            if (Date.now() - session.updatedAt > 2 * 60 * 1000) requestCancel(session);
            else if (session.child && Date.now() - session.lastPollAt > 30 * 1000) requestCancel(session);
        }, 2000);
        session.watchdog.unref?.();
        void runner(session);
        return session;
    };

    const streamSessionSse = (request, response, session, origin) => {
        request.setTimeout(0);
        response.setTimeout(0);
        response.socket?.setKeepAlive?.(true);
        response.writeHead(200, {
            'content-type': 'text/event-stream; charset=utf-8',
            'cache-control': 'no-cache, no-transform',
            connection: 'keep-alive',
            'x-accel-buffering': 'no',
            'x-content-type-options': 'nosniff',
            'access-control-allow-origin': origin,
            vary: 'Origin',
        });
        response.flushHeaders?.();
        writeSseSession(response, session);
        if (TERMINAL_STATUSES.has(session.status)) {
            const closeTimer = setTimeout(() => {
                if (!response.destroyed && !response.writableEnded) response.end();
            }, 500);
            closeTimer.unref?.();
            return;
        }
        let cleaned = false;
        let heartbeat = null;
        const subscriber = {
            response,
            cleanup() {
                if (cleaned) return;
                cleaned = true;
                if (heartbeat) {
                    clearInterval(heartbeat);
                    heartbeat = null;
                }
                session.subscribers.delete(subscriber);
                session.lastPollAt = Date.now();
                if (!response.destroyed && !response.writableEnded) response.end();
            },
        };
        heartbeat = setInterval(() => {
            if (!writeSseKeepalive(response)) subscriber.cleanup();
        }, 15_000);
        heartbeat.unref?.();
        session.subscribers.add(subscriber);
        request.once('close', () => subscriber.cleanup());
        response.once('close', () => subscriber.cleanup());
    };

    const preemptBackgroundSession = async () => {
        const session = activeSessionId ? sessions.get(activeSessionId) : null;
        if (!session || session.background !== true) return;
        requestCancel(session);
        const deadline = Date.now() + 3000;
        while (Date.now() < deadline) {
            if (activeSessionId !== session.id || TERMINAL_STATUSES.has(session.status)) {
                return;
            }
            await new Promise((resolve) => setTimeout(resolve, 50));
        }
    };

    return {
        hasActiveSession: () => Boolean(activeSessionId),
        clearActiveSession: (sessionId) => {
            if (activeSessionId === sessionId) activeSessionId = null;
        },
        preemptBackgroundSession,
        getSession: (id) => sessions.get(id),
        cancelAllSessions: () => {
            for (const session of sessions.values()) {
                requestCancel(session);
                for (const subscriber of Array.from(session.subscribers || [])) subscriber.cleanup();
            }
        },
        setSession,
        notifySessionSubscribers,
        requestCancel,
        startManagedSession,
        streamSessionSse,
    };
}
