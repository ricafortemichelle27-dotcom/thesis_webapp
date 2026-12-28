import { createHash, randomUUID } from 'node:crypto';
import {
    centralId,
    studentProfile,
    timestamp,
    validateOperation,
} from '../../../shared/kiosk-sync-contract.mjs';
import { nowISO } from './constants.js';
import { applyEventSnapshots } from './eventRepository.js';
import { applyStudentSnapshots, getStudent } from './studentRepository.js';

/** Bind this local kiosk database permanently to one validated central backend origin. */
export async function bindBackend(ctx, origin) {
    const url = new URL(origin);
    if (
        url.username ||
        url.password ||
        url.pathname !== '/' ||
        url.search ||
        url.hash ||
        !(
            url.protocol === 'https:' ||
            (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
        )
    ) {
        throw new Error('Backend must be an HTTPS origin (HTTP allowed only on loopback)');
    }
    return ctx.transaction(async () => {
        const existing = (await ctx.get('SELECT backend_origin FROM kiosk_metadata')).backend_origin;
        if (existing && existing !== url.origin) {
            throw new Error('Database belongs to a different backend; explicit reprovisioning required');
        }
        await ctx.run('UPDATE kiosk_metadata SET backend_origin = ?', [url.origin]);
        return url.origin;
    });
}

/** Append an outbound synchronization operation to the durable transactional outbox. */
export async function enqueueOutbox(ctx, kind, student, attendance) {
    await ctx.run(
        'INSERT INTO sync_outbox(operation_id,kind,local_student_id,local_attendance_id,created_at) VALUES (?,?,?,?,?)',
        [randomUUID(), kind, student, attendance, nowISO()],
    );
}

async function acceptSnapshotCursor(ctx, scope, cursor) {
    const hashedScope = createHash('sha256').update(scope).digest('hex');
    const previous = await ctx.get('SELECT snapshot_cursor FROM sync_metadata WHERE scope=?', [hashedScope]);
    if (previous && previous.snapshot_cursor >= cursor) return false;
    await ctx.run(
        'INSERT INTO sync_metadata VALUES (?,?,?) ON DUPLICATE KEY UPDATE snapshot_cursor=VALUES(snapshot_cursor),last_success_at=VALUES(last_success_at)',
        [hashedScope, cursor, nowISO()],
    );
    return true;
}

/** Apply one selected-scope central snapshot atomically. No biometric field is touched. */
export async function applySnapshot(ctx, payload, scope = 'selected-cache') {
    const {
        students = [],
        events = [],
        deleted_student_ids = [],
        deleted_event_ids = [],
        cursor,
    } = payload;
    timestamp(cursor);
    return ctx.transaction(async () => {
        const accept = (targetScope, targetCursor) => acceptSnapshotCursor(ctx, targetScope, targetCursor);
        await applyStudentSnapshots(ctx, accept, { students, deleted_student_ids, cursor });
        await applyEventSnapshots(ctx, accept, { events, deleted_event_ids, cursor });
        await accept(scope, cursor);
    });
}

/** Claim the next eligible outbox item and grant a 60-second inflight lease. */
export async function claimNext(ctx, kioskId, now = Date.now()) {
    return ctx.transaction(async () => {
        const row = await ctx.get(
            `SELECT q.* FROM sync_outbox q
                LEFT JOIN attendance a ON a.local_attendance_id=q.local_attendance_id
                LEFT JOIN students s ON s.local_student_id=a.local_student_id
                WHERE ((q.state='pending' AND q.next_attempt_at <= ?) OR (q.state='inflight' AND q.lease_until <= ?))
                AND (q.kind='student.register' OR s.central_student_id IS NOT NULL)
                AND (q.kind!='attendance.out' OR EXISTS(SELECT 1 FROM sync_outbox i WHERE i.local_attendance_id=q.local_attendance_id AND i.kind='attendance.in' AND i.state='acked'))
                ORDER BY q.created_at,q.sequence_id LIMIT 1`,
            [now, now],
        );
        if (!row) return null;

        let data;
        if (row.kind === 'student.register') {
            data = studentProfile(await getStudent(ctx, row.local_student_id));
        } else {
            const attendance = await ctx.get(
                `SELECT a.*,s.central_student_id FROM attendance a JOIN students s ON s.local_student_id=a.local_student_id WHERE local_attendance_id=?`,
                [row.local_attendance_id],
            );
            data = {
                student_id: attendance.central_student_id,
                event_id: attendance.central_event_id,
                occurred_at: row.kind === 'attendance.in' ? attendance.time_in : attendance.time_out,
            };
        }

        const payload = validateOperation({
            protocol_version: 1,
            kiosk_id: kioskId,
            operation_id: row.operation_id,
            kind: row.kind,
            data,
        });
        const leaseToken = randomUUID();
        await ctx.run(
            "UPDATE sync_outbox SET state='inflight',lease_token=?,lease_until=?,attempts=attempts+1 WHERE operation_id=?",
            [leaseToken, now + 60000, row.operation_id],
        );
        return { leaseToken, payload };
    });
}

/** Acknowledge an inflight outbox operation using the signed central receipt. */
export async function acknowledge(ctx, kioskId, operationId, leaseToken, receipt) {
    return ctx.transaction(async () => {
        const row = await ctx.get(
            "SELECT * FROM sync_outbox WHERE operation_id=? AND lease_token=? AND state='inflight'",
            [operationId, leaseToken],
        );
        if (!row) throw new Error('Stale sync lease');
        if (receipt.operation_id !== operationId || receipt.kiosk_id !== kioskId || receipt.kind !== row.kind) {
            throw new Error('Receipt does not match operation');
        }
        const id = centralId(receipt.central_id);
        if (row.kind === 'student.register') {
            await ctx.run('UPDATE students SET central_student_id=? WHERE local_student_id=? AND central_student_id IS NULL', [
                id,
                row.local_student_id,
            ]);
        } else {
            const attendance = await ctx.get(
                'SELECT central_attendance_id FROM attendance WHERE local_attendance_id=?',
                [row.local_attendance_id],
            );
            if (attendance.central_attendance_id != null && attendance.central_attendance_id !== id) {
                throw new Error('Central attendance mapping changed');
            }
            await ctx.run('UPDATE attendance SET central_attendance_id=? WHERE local_attendance_id=?', [
                id,
                row.local_attendance_id,
            ]);
        }
        await ctx.run(
            "UPDATE sync_outbox SET state='acked',lease_token=NULL,lease_until=NULL,last_error_code=NULL,acknowledged_at=? WHERE operation_id=?",
            [nowISO(), operationId],
        );
    });
}

/** Mark an inflight operation as failed with exponential backoff or conflict state. */
export async function fail(
    ctx,
    operationId,
    leaseToken,
    { conflict = false, code = 'TRANSPORT_ERROR', now = Date.now() } = {},
) {
    // Persist a bounded code, never HTTP bodies, profiles, templates, credentials, or stack traces.
    const safeCode = /^[A-Z0-9_]{1,64}$/.test(code) ? code : 'SYNC_ERROR';
    return ctx.transaction(async () => {
        const row = await ctx.get(
            "SELECT attempts FROM sync_outbox WHERE operation_id=? AND lease_token=? AND state='inflight'",
            [operationId, leaseToken],
        );
        if (!row) throw new Error('Stale sync lease');
        await ctx.run(
            'UPDATE sync_outbox SET state=?,lease_token=NULL,lease_until=NULL,last_error_code=?,next_attempt_at=? WHERE operation_id=? AND lease_token=?',
            [
                conflict ? 'conflict' : 'pending',
                safeCode,
                now + Math.min(3600000, 1000 * 2 ** Math.min(row.attempts, 12)),
                operationId,
                leaseToken,
            ],
        );
    });
}

/** Reset a conflicted outbox operation back to pending status for retry. */
export async function retryConflict(ctx, operationId) {
    return ctx.transaction(() =>
        ctx.run("UPDATE sync_outbox SET state='pending',next_attempt_at=0,last_error_code=NULL WHERE operation_id=? AND state='conflict'", [
            operationId,
        ]),
    );
}

/** Return the ordered list of sync outbox entries for monitoring/diagnostics. */
export async function syncStatus(ctx) {
    return await ctx.all(
        'SELECT operation_id,kind,state,attempts,next_attempt_at,last_error_code,acknowledged_at FROM sync_outbox ORDER BY created_at,sequence_id',
        [],
    );
}

/** Return central student and event IDs tracked in the local kiosk cache. */
export async function cacheSelection(ctx) {
    return {
        student_ids: (
            await ctx.all('SELECT central_student_id AS id FROM students WHERE central_student_id IS NOT NULL')
        ).map((r) => r.id),
        event_ids: (await ctx.all('SELECT central_event_id AS id FROM events')).map((r) => r.id),
    };
}
