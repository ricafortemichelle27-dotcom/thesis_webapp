import { existsSync } from 'node:fs';
import { centralId, studentProfile } from '../../../shared/kiosk-sync-contract.mjs';
import {
    checkOrigin,
    errorText,
    loopbackHostAllowed,
    publicError,
    readJson,
    sendJson,
} from './httpUtils.js';
import { publicSession } from './sessionManager.js';

/** Build the loopback HTTP request router for enrollment, attendance scan, and SSE endpoints. */
export function createRequestHandler({ config, sessionManager, workflows }) {
    const { port, helperPath } = config;

    return async function handleRequest(request, response) {
        if (!loopbackHostAllowed(request.headers.host, port)) {
            sendJson(response, 403, { message: 'The kiosk bridge is loopback-only.' });
            return;
        }

        const origin = checkOrigin(request, response, config);
        if (!origin) return;

        if (request.method === 'OPTIONS') {
            response.writeHead(204, {
                'access-control-allow-origin': origin,
                'access-control-allow-methods': 'GET, POST, OPTIONS',
                'access-control-allow-headers': 'content-type',
                'access-control-max-age': '300',
                vary: 'Origin',
            });
            response.end();
            return;
        }

        const path = new URL(request.url, `http://127.0.0.1:${port}`).pathname;
        if (request.method === 'GET' && path === '/api/health') {
            sendJson(
                response,
                200,
                { ok: true, scannerHelperBuilt: existsSync(helperPath), scannerMode: config.scannerMode },
                origin,
            );
            return;
        }

        if (request.method === 'POST' && path === '/api/enrollments') {
            await sessionManager.preemptBackgroundSession();
            if (sessionManager.hasActiveSession()) {
                sendJson(response, 409, { message: 'A fingerprint scan is already in progress on this kiosk.' }, origin);
                return;
            }
            let body;
            try {
                body = await readJson(request);
            } catch (error) {
                sendJson(response, error.statusCode || 400, { message: errorText(error) }, origin);
                return;
            }
            if (
                !body ||
                typeof body !== 'object' ||
                Array.isArray(body) ||
                Object.keys(body).sort().join(',') !== 'fingerPosition,profile' ||
                !Number.isInteger(body.fingerPosition) ||
                body.fingerPosition < 1 ||
                body.fingerPosition > 10
            ) {
                sendJson(response, 400, { message: 'Choose a valid finger before enrolling.' }, origin);
                return;
            }
            let profile;
            try {
                profile = studentProfile(body.profile);
            } catch (error) {
                sendJson(response, 400, { message: publicError(error) }, origin);
                return;
            }
            const session = sessionManager.startManagedSession(
                {
                    kind: 'enrollment',
                    profile,
                    fingerPosition: body.fingerPosition,
                    totalScans: 3,
                },
                workflows.runEnrollment,
            );
            sendJson(response, 202, { id: session.id, status: session.status }, origin);
            return;
        }

        if (request.method === 'POST' && path === '/api/attendance-scans') {
            let body;
            try {
                body = await readJson(request);
            } catch (error) {
                sendJson(response, error.statusCode || 400, { message: errorText(error) }, origin);
                return;
            }
            const allowedKeys = new Set(['attendanceMode', 'eventId', 'background']);
            const bodyKeys = body && typeof body === 'object' && !Array.isArray(body) ? Object.keys(body) : [];
            const hasOnlyAllowedKeys = bodyKeys.every((key) => allowedKeys.has(key));
            const validBackground = body?.background === undefined || typeof body.background === 'boolean';
            if (
                !body ||
                typeof body !== 'object' ||
                Array.isArray(body) ||
                !hasOnlyAllowedKeys ||
                !validBackground ||
                body.eventId === undefined ||
                !['in', 'late-in', 'out', 'mid-event'].includes(body.attendanceMode)
            ) {
                sendJson(
                    response,
                    400,
                    { message: 'Provide a valid eventId and attendanceMode (in, late-in, out, or mid-event).' },
                    origin,
                );
                return;
            }
            let validEventId;
            try {
                validEventId = centralId(body.eventId);
            } catch {
                sendJson(response, 400, { message: 'Provide a valid central event ID.' }, origin);
                return;
            }
            const isBackground = Boolean(body.background);
            if (!isBackground) {
                await sessionManager.preemptBackgroundSession();
            }
            if (sessionManager.hasActiveSession()) {
                sendJson(response, 409, { message: 'A fingerprint scan is already in progress on this kiosk.' }, origin);
                return;
            }
            const session = sessionManager.startManagedSession(
                {
                    kind: 'attendance',
                    eventId: validEventId,
                    attendanceMode: body.attendanceMode,
                    background: isBackground,
                    totalScans: 1,
                },
                workflows.runAttendanceScan,
            );
            sendJson(response, 202, { id: session.id, status: session.status }, origin);
            return;
        }

        const sessionMatch = path.match(
            /^\/api\/(enrollments|attendance-scans)\/([0-9a-f-]{36})(?:\/(cancel|stream))?$/i,
        );
        if (sessionMatch) {
            const expectedKind = sessionMatch[1] === 'enrollments' ? 'enrollment' : 'attendance';
            const session = sessionManager.getSession(sessionMatch[2]);
            if (!session || session.kind !== expectedKind) {
                sendJson(response, 404, { message: 'Fingerprint session expired. Start again.' }, origin);
                return;
            }
            session.lastPollAt = Date.now();
            if (request.method === 'POST' && sessionMatch[3] === 'cancel') {
                sessionManager.requestCancel(session);
                sendJson(response, 202, publicSession(session), origin);
                return;
            }
            if (request.method === 'GET' && sessionMatch[3] === 'stream') {
                sessionManager.streamSessionSse(request, response, session, origin);
                return;
            }
            if (request.method === 'GET' && !sessionMatch[3]) {
                sendJson(response, 200, publicSession(session), origin);
                return;
            }
        }

        sendJson(response, 404, { message: 'Kiosk endpoint not found.' }, origin);
    };
}
