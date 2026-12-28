import {
    getRegisteredClients,
    parseTopics,
    peekSequence,
    writeFrame,
} from "./clientRegistry.js";

/** Handle an incoming Server-Sent Events subscription request. */
export function sseStreamHandler(req, res) {
    const clients = getRegisteredClients();
    req.setTimeout(0);
    res.setTimeout(0);
    res.socket?.setKeepAlive?.(true);

    const topics = parseTopics(req.query?.topics);

    res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
    });
    res.flushHeaders?.();

    const handshake = {
        type: "connected",
        seq: peekSequence() - 1,
        timestamp: new Date().toISOString(),
    };
    writeFrame(res, `retry: 2000\ndata: ${JSON.stringify(handshake)}\n\n`);

    let heartbeat = null;
    let closed = false;

    const client = {
        res,
        topics,
        cleanup() {
            if (closed) {
                return;
            }
            closed = true;
            if (heartbeat) {
                clearInterval(heartbeat);
                heartbeat = null;
            }
            clients.delete(client);
            if (!res.destroyed && !res.writableEnded) {
                res.end();
            }
        },
    };

    clients.add(client);

    heartbeat = setInterval(() => {
        if (!writeFrame(res, ": keepalive\n\n")) {
            client.cleanup();
        }
    }, 25_000);
    heartbeat.unref?.();

    req.on("close", () => client.cleanup());
    res.on("close", () => client.cleanup());
}
