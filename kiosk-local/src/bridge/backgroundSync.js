import { synchronize } from '../sync.js';
import { errorText } from './httpUtils.js';

/** Coordinate serialized background outbox synchronization and backend SSE triggers. */
export function createSyncCoordinator(getDatabase) {
    let syncInFlight = false;
    let syncPending = false;

    const triggerBackgroundSync = () => {
        const backendOrigin = process.env.KIOSK_BACKEND_ORIGIN;
        const token = process.env.KIOSK_SYNC_TOKEN;
        const database = getDatabase();
        if (!backendOrigin || !token || token.length < 32 || !database) return;
        if (syncInFlight) {
            syncPending = true;
            return;
        }
        syncInFlight = true;
        void synchronize(database, { backendOrigin, token })
            .catch((error) => {
                process.stderr.write(`Kiosk background sync warning: ${errorText(error)}\n`);
            })
            .finally(() => {
                syncInFlight = false;
                if (syncPending) {
                    syncPending = false;
                    triggerBackgroundSync();
                }
            });
    };

    const startBackendLiveStream = () => {
        const backendOrigin = process.env.KIOSK_BACKEND_ORIGIN?.trim().replace(/\/$/, '');
        const token = process.env.KIOSK_SYNC_TOKEN;
        if (!backendOrigin || !token || token.length < 32) return () => {};

        const controller = new AbortController();
        let backoffMs = 2000;
        let stopped = false;

        const sleep = (ms) =>
            new Promise((resolve) => {
                if (stopped) {
                    resolve();
                    return;
                }
                const timer = setTimeout(resolve, ms);
                timer.unref?.();
                controller.signal.addEventListener(
                    'abort',
                    () => {
                        clearTimeout(timer);
                        resolve();
                    },
                    { once: true },
                );
            });

        const handleSsePayload = (rawData) => {
            if (!rawData) return;
            try {
                const event = JSON.parse(rawData);
                if (
                    event?.type === 'connected' ||
                    event?.topic === 'events' ||
                    event?.topic === 'students'
                ) {
                    triggerBackgroundSync();
                }
            } catch {
                // Ignore malformed SSE comment/frame payloads.
            }
        };

        const consumeLoop = async () => {
            while (!stopped && !controller.signal.aborted) {
                try {
                    const response = await fetch(
                        `${backendOrigin}/api/live/stream?topics=events,students`,
                        {
                            headers: { Accept: 'text/event-stream' },
                            signal: controller.signal,
                        },
                    );
                    if (!response.ok || !response.body) {
                        throw new Error(`HTTP ${response.status}`);
                    }
                    backoffMs = 2000;
                    const reader = response.body.getReader();
                    const decoder = new TextDecoder();
                    let buffer = '';
                    while (!stopped) {
                        const { value, done } = await reader.read();
                        if (done) break;
                        buffer += decoder.decode(value, { stream: true });
                        const blocks = buffer.split(/\r?\n\r?\n/);
                        buffer = blocks.pop() ?? '';
                        for (const block of blocks) {
                            const dataLines = block
                                .split(/\r?\n/)
                                .filter((line) => line.startsWith('data:'))
                                .map((line) => line.slice(5).trimStart());
                            if (dataLines.length) {
                                handleSsePayload(dataLines.join('\n'));
                            }
                        }
                    }
                } catch (error) {
                    if (stopped || controller.signal.aborted) break;
                    process.stderr.write(
                        `Kiosk live stream reconnect wait (${backoffMs}ms): ${errorText(error)}\n`,
                    );
                }
                await sleep(backoffMs);
                backoffMs = Math.min(30_000, backoffMs * 2);
            }
        };

        void consumeLoop();
        return () => {
            stopped = true;
            controller.abort();
        };
    };

    return {
        triggerBackgroundSync,
        startBackendLiveStream,
    };
}
