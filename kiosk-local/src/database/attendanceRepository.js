import { randomUUID } from 'node:crypto';
import {
    centralId,
    doesStudentMatchEligibility,
    timestamp,
} from '../../../shared/kiosk-sync-contract.mjs';
import { nowISO } from './constants.js';
import { getEvent } from './eventRepository.js';
import { getStudent } from './studentRepository.js';

/** Fetch the local attendance record for a student and event, if any. */
export async function getAttendance(ctx, localStudentId, eventId) {
    centralId(eventId);
    return ctx.get(
        'SELECT * FROM attendance WHERE local_student_id=? AND central_event_id=?',
        [localStudentId, eventId],
    );
}

/** Record local check-in or check-out attendance after checking cached student & event eligibility. */
export async function recordAttendance(ctx, enqueue, localStudentId, eventId, direction, occurredAt = nowISO()) {
    centralId(eventId);
    timestamp(occurredAt);
    if (!['in', 'out'].includes(direction)) {
        throw new Error('Invalid attendance direction');
    }

    return ctx.transaction(async () => {
        const student = await getStudent(ctx, localStudentId);
        const event = await getEvent(ctx, eventId);
        if (student?.status !== 'active' || event?.status !== 'approved') {
            throw new Error('Active student and approved cached event required');
        }
        if (!doesStudentMatchEligibility(student, event.eligibility)) {
            throw new Error('Student is not eligible');
        }

        let row = await ctx.get(
            'SELECT * FROM attendance WHERE local_student_id=? AND central_event_id=?',
            [localStudentId, eventId],
        );
        if (row?.[`time_${direction}`]) {
            return row; // Repeat scans do not change an immutable operation.
        }
        if (direction === 'out') {
            if (!row || occurredAt < row.time_in) {
                throw new Error('Time out requires an earlier time in');
            }
            await ctx.run('UPDATE attendance SET time_out=? WHERE local_attendance_id=?', [
                occurredAt,
                row.local_attendance_id,
            ]);
        } else {
            const id = randomUUID();
            await ctx.run(
                'INSERT INTO attendance(local_attendance_id,local_student_id,central_event_id,time_in) VALUES (?,?,?,?)',
                [id, localStudentId, eventId, occurredAt],
            );
            row = { local_attendance_id: id };
        }
        await enqueue(`attendance.${direction}`, null, row.local_attendance_id);
        return await ctx.get('SELECT * FROM attendance WHERE local_attendance_id=?', [
            row.local_attendance_id,
        ]);
    });
}
