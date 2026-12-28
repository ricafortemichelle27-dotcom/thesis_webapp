import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';

function writeChunk(stream, value) {
    return new Promise((resolve, reject) => {
        stream.write(value, (error) => (error ? reject(error) : resolve()));
    });
}

function decodeNativeError(value) {
    try {
        return Buffer.from(value, 'base64').toString('utf8').slice(0, 500);
    } catch {
        return 'Fingerprint reader failed. Reconnect the reader and retry.';
    }
}

function handleNativeLine(session, line, sessionManager) {
    let terminalHandled = false;
    const prevStatus = session.status;
    const prevCount = session.scanCount;
    const prevMessage = session.message;

    if (line === 'CONNECTED') {
        session.connectedResolve?.();
        session.status = 'loading-index';
        session.message =
            session.kind === 'attendance'
                ? 'Loading encrypted kiosk enrollments for identification…'
                : 'Loading encrypted kiosk enrollments for duplicate checking…';
    } else if (line === 'READY') {
        session.status = 'waiting-for-finger';
        session.message =
            session.kind === 'attendance'
                ? 'Place your finger on the reader to scan.'
                : `Place the selected finger on the reader (${session.scanCount + 1} of 3).`;
    } else if (line.startsWith('MATCHED:')) {
        const fid = Number(line.slice('MATCHED:'.length).split(':')[0]);
        if (Number.isInteger(fid) && fid >= 1) {
            session.matchedFid = fid;
            session.scanCount = 1;
            session.status = 'identified';
            session.message = 'Fingerprint recognized. Verifying eligibility…';
        }
    } else if (line === 'NO_MATCH') {
        session.noMatch = true;
        session.errorCode = 'NOT_RECOGNIZED';
        session.nativeError = 'The scanned fingerprint could not be matched with a registered student.';
    } else if (line.startsWith('CAPTURED:')) {
        const count = Number(line.slice('CAPTURED:'.length));
        if (Number.isInteger(count) && count >= 1 && count <= 3) session.scanCount = count;
        if (session.scanCount >= 3) {
            session.status = 'merging';
            session.message = 'Three scans captured. Preparing the fingerprint template…';
        } else {
            session.status = 'waiting-for-lift';
            session.message = `Scan ${session.scanCount} of 3 accepted. Lift your finger completely before scanning again.`;
        }
    } else if (line.startsWith('RELEASED:')) {
        session.status = 'waiting-for-finger';
        session.message = `Scan ${session.scanCount} of 3 accepted. Place the same finger again.`;
    } else if (line.startsWith('MISMATCH:')) {
        session.status = 'waiting-for-lift';
        session.message =
            'That scan did not match the earlier scans. Lift your finger, then place the same finger again.';
    } else if (line === 'MERGING') {
        session.status = 'merging';
        session.message = 'Combining the three matching scans…';
    } else if (line === 'DUPLICATE') {
        session.nativeError =
            'This fingerprint is already enrolled. Choose another finger or use the existing enrollment.';
        sessionManager.setSession(session, 'failed', session.nativeError);
        terminalHandled = true;
        session.connectedReject?.(new Error(session.nativeError));
    } else if (line.startsWith('ERROR:')) {
        session.nativeError = decodeNativeError(line.slice('ERROR:'.length));
        session.connectedReject?.(new Error(session.nativeError));
    } else if (line.startsWith('CANCELLED:')) {
        session.nativeError = decodeNativeError(line.slice('CANCELLED:'.length));
    }

    session.updatedAt = Date.now();
    if (
        !terminalHandled &&
        (session.status !== prevStatus ||
            session.scanCount !== prevCount ||
            session.message !== prevMessage)
    ) {
        sessionManager.notifySessionSubscribers(session);
    }
}

/** Spawn the native ZK9500 capture binary, stream the encrypted template index, and capture/identify. */
export async function executeNativeScanner({ database, helperPath, sessionManager, session, args }) {
    let child;
    let stderrPending = Buffer.alloc(0);
    const templateChunks = [];
    const studentIdsByFid = [];
    let templateLength = null;
    let templateHeaderSeen = false;
    let templateFrameComplete = false;
    let templateBytes = 0;
    let streamFailure = null;
    let closeResolve;
    const closed = new Promise((resolve) => {
        closeResolve = resolve;
    });
    const connected = new Promise((resolve, reject) => {
        session.connectedResolve = resolve;
        session.connectedReject = reject;
    });

    try {
        if (!existsSync(helperPath)) {
            throw new Error(
                'ZK9500 capture helper is not built. Run npm run build:scanner from kiosk-local.',
            );
        }
        child = spawn(helperPath, args, {
            cwd: dirname(helperPath),
            windowsHide: true,
            stdio: ['pipe', 'pipe', 'pipe'],
        });
        session.child = child;
        child.stdin.on('error', (error) => {
            streamFailure = error;
        });
        // The native SDK writes diagnostics to stdout. Drain and discard them; template bytes use a framed stderr message.
        child.stdout.on('data', () => {});

        const consumeNativeStderr = (chunk) => {
            if (chunk.length) {
                const combined = Buffer.concat([stderrPending, chunk]);
                stderrPending.fill(0);
                stderrPending = combined;
            }
            while (stderrPending.length) {
                if (templateHeaderSeen) {
                    if (templateFrameComplete) {
                        streamFailure = new Error('Unexpected data followed the fingerprint template.');
                        stderrPending.fill(0);
                        stderrPending = Buffer.alloc(0);
                        return;
                    }
                    const remaining = templateLength - templateBytes;
                    const take = Math.min(remaining, stderrPending.length);
                    templateChunks.push(Buffer.from(stderrPending.subarray(0, take)));
                    templateBytes += take;
                    const rest = Buffer.from(stderrPending.subarray(take));
                    stderrPending.fill(0);
                    stderrPending = rest;
                    if (templateBytes === templateLength) templateFrameComplete = true;
                    continue;
                }
                const newline = stderrPending.indexOf(10);
                if (newline < 0) {
                    if (stderrPending.length > 4096) {
                        streamFailure = new Error('Invalid ZK9500 bridge response.');
                        stderrPending.fill(0);
                        stderrPending = Buffer.alloc(0);
                    }
                    return;
                }
                const line = stderrPending.subarray(0, newline).toString('utf8').replace(/\r$/, '');
                const rest = Buffer.from(stderrPending.subarray(newline + 1));
                stderrPending.fill(0);
                stderrPending = rest;
                if (line.startsWith('TEMPLATE:')) {
                    const length = Number(line.slice('TEMPLATE:'.length));
                    if (!Number.isInteger(length) || length < 1 || length > 2048 || templateHeaderSeen) {
                        streamFailure = new Error('The ZK9500 returned an invalid template frame.');
                        return;
                    }
                    templateLength = length;
                    templateHeaderSeen = true;
                } else if (line) {
                    handleNativeLine(session, line, sessionManager);
                }
            }
        };

        child.stderr.on('data', (chunk) => consumeNativeStderr(chunk));
        child.once('error', (error) => {
            streamFailure = error;
            session.connectedReject?.(error);
            closeResolve({ code: -1, signal: null });
        });
        child.once('close', (code, signal) => {
            if (templateHeaderSeen && !templateFrameComplete) {
                streamFailure = new Error('The ZK9500 returned an incomplete fingerprint template.');
                stderrPending.fill(0);
                stderrPending = Buffer.alloc(0);
            } else if (stderrPending.length) {
                const tail = stderrPending.toString('utf8').replace(/\r?\n$/, '');
                stderrPending.fill(0);
                stderrPending = Buffer.alloc(0);
                if (tail) handleNativeLine(session, tail, sessionManager);
            }
            closeResolve({ code, signal });
        });

        const connectTimer = setTimeout(
            () => session.connectedReject?.(new Error('Timed out connecting to the ZK9500 reader.')),
            15000,
        );
        connectTimer.unref?.();
        try {
            await connected;
        } finally {
            clearTimeout(connectTimer);
        }

        await database.withFingerprintIndex({
            begin: async (count) => {
                const header = Buffer.alloc(4);
                header.writeInt32LE(count, 0);
                try {
                    await writeChunk(child.stdin, header);
                } finally {
                    header.fill(0);
                }
            },
            template: async (template, meta) => {
                if (session.cancelRequested) throw new Error('Scan cancelled.');
                if (streamFailure) throw streamFailure;
                studentIdsByFid.push(meta?.localStudentId ?? null);
                const length = Buffer.alloc(4);
                length.writeInt32LE(template.length, 0);
                try {
                    await writeChunk(child.stdin, length);
                    await writeChunk(child.stdin, template);
                } finally {
                    length.fill(0);
                }
            },
        });

        session.catalogueSent = true;
        if (session.cancelRequested) {
            child.stdin.write('CANCEL\n');
            child.stdin.end();
        }

        const { code } = await closed;
        if (session.cancelRequested || code === 2) {
            sessionManager.setSession(
                session,
                'cancelled',
                session.kind === 'attendance'
                    ? 'Fingerprint attendance scan cancelled.'
                    : 'Fingerprint enrollment cancelled.',
            );
            return { cancelled: true, studentIdsByFid, template: null };
        }
        if (session.noMatch || code === 3) {
            session.errorCode = 'NOT_RECOGNIZED';
            throw new Error(
                session.nativeError || 'The scanned fingerprint could not be matched with a registered student.',
            );
        }
        if (streamFailure) throw streamFailure;
        if (code !== 0) {
            throw new Error(
                session.nativeError || 'The ZK9500 capture process stopped. Close other scanner apps and retry.',
            );
        }

        let template = null;
        if (!args.includes('--identify')) {
            if (!templateHeaderSeen || !templateFrameComplete || templateBytes !== templateLength) {
                throw new Error('The ZK9500 did not return a complete fingerprint template.');
            }
            template = Buffer.concat(templateChunks, templateBytes);
            if (!template.length || template.length > 2048) {
                template.fill(0);
                throw new Error('The ZK9500 returned an invalid merged template.');
            }
        }
        return { cancelled: false, studentIdsByFid, template };
    } finally {
        if (child && child.exitCode === null && child.signalCode === null) {
            if (session.catalogueSent && !child.stdin.destroyed) child.stdin.write('CANCEL\n');
            if (!session.catalogueSent && !child.stdin.destroyed) child.stdin.end();
        }
        if (child) await Promise.race([closed, new Promise((resolve) => setTimeout(resolve, 3000))]);
        if (child && child.exitCode === null && child.signalCode === null) child.kill();
        for (const chunk of templateChunks) chunk.fill(0);
        templateChunks.length = 0;
        stderrPending.fill(0);
        session.child = null;
        session.connectedResolve = null;
        session.connectedReject = null;
        session.catalogueSent = false;
    }
}
