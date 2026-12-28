/** Write a JSON HTTP response with strict security headers and optional CORS origin. */
export function sendJson(response, statusCode, body, origin) {
    response.writeHead(statusCode, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        ...(origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}),
    });
    response.end(JSON.stringify(body));
}

/** Extract a safe human-readable error message from a thrown value. */
export function errorText(error) {
    return error instanceof Error ? error.message : 'Fingerprint scan failed.';
}

/** Read and parse a bounded JSON request body (max 16 KiB). */
export function readJson(request) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        request.on('data', (chunk) => {
            size += chunk.length;
            if (size > 16 * 1024) {
                reject(Object.assign(new Error('Request body is too large.'), { statusCode: 413 }));
                request.destroy();
                return;
            }
            chunks.push(chunk);
        });
        request.on('end', () => {
            try {
                resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
            } catch {
                reject(Object.assign(new Error('Invalid JSON request.'), { statusCode: 400 }));
            }
        });
        request.on('error', reject);
    });
}

/** Check whether the Host header targets loopback on the configured bridge port. */
export function loopbackHostAllowed(host, port) {
    return new Set([`127.0.0.1:${port}`, `localhost:${port}`]).has(host || '');
}

/** Validate the Origin header against the bridge allowlist and apply CORS headers. */
export function checkOrigin(request, response, { port, allowedOrigins }) {
    const origin = request.headers.origin;
    if (!origin || !allowedOrigins.includes(origin) || !loopbackHostAllowed(request.headers.host, port)) {
        sendJson(response, 403, { message: 'This kiosk request origin is not allowed.' });
        return null;
    }
    response.setHeader('access-control-allow-origin', origin);
    response.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
    response.setHeader('access-control-allow-headers', 'content-type');
    response.setHeader('access-control-max-age', '300');
    response.setHeader('vary', 'Origin');
    return origin;
}

/** Redact internal errors while passing through safe validation feedback. */
export function publicError(error) {
    const known = new Set([
        'Missing student_id',
        'Missing lastname',
        'Missing firstname',
        'Missing department',
        'Student number already exists with different details',
        'This student already has that finger enrolled',
    ]);
    return known.has(error?.message) ||
        /^Invalid (student_id|lastname|firstname|middlename|suffix|department|major_program|year_level)$/.test(
            error?.message || '',
        )
        ? error.message
        : 'Kiosk fingerprint service error. Check its local database and scanner connection.';
}
