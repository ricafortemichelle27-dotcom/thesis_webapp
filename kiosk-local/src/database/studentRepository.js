import { randomUUID } from 'node:crypto';
import { centralId, studentFields, studentProfile } from '../../../shared/kiosk-sync-contract.mjs';
import { nowISO } from './constants.js';

/** Register or verify an identical locally created student profile and enqueue sync outbox. */
export async function registerStudent(ctx, enqueue, input) {
    const profile = studentProfile(input);
    return ctx.transaction(async () => {
        const existing = await ctx.get('SELECT * FROM students WHERE student_id = ?', [profile.student_id]);
        if (existing) {
            if (studentFields.some((field) => existing[field] !== profile[field])) {
                throw new Error('Student number already exists with different details');
            }
            return existing;
        }
        const id = randomUUID();
        await ctx.run(
            `INSERT INTO students(local_student_id,${studentFields.join(',')},cached_at,created_locally)
                VALUES (${Array(10).fill('?').join(',')},1)`,
            [id, ...studentFields.map((field) => profile[field]), nowISO()],
        );
        await enqueue('student.register', id, null);
        return await getStudent(ctx, id);
    });
}

/** Fetch a locally stored student by local UUID. */
export async function getStudent(ctx, localId) {
    return await ctx.get('SELECT * FROM students WHERE local_student_id = ?', [localId]);
}

/** Find a locally stored student by university student number. */
export async function findStudent(ctx, studentNumber) {
    return await ctx.get('SELECT * FROM students WHERE student_id = ?', [studentNumber]);
}

/** Upsert cached central student records within an active snapshot transaction. */
export async function applyStudentSnapshots(ctx, acceptSnapshot, { students = [], deleted_student_ids = [], cursor }) {
    for (const input of students) {
        const id = centralId(input.id);
        const profile = studentProfile(input);
        if (!(await acceptSnapshot(`student:${id}`, cursor))) continue;
        const existing = await ctx.all(
            'SELECT * FROM students WHERE central_student_id = ? OR student_id = ?',
            [id, profile.student_id],
        );
        if (existing.length > 1 || existing.some((row) => row.central_student_id !== id)) {
            throw new Error('Student identity conflict; synchronize pending registration first');
        }
        if (!['active', 'inactive'].includes(input.status)) {
            throw new Error('Invalid student status');
        }
        await ctx.run(
            `INSERT INTO students(local_student_id,central_student_id,${studentFields.join(',')},status,central_updated_at,cached_at)
                VALUES (${Array(13).fill('?').join(',')}) ON DUPLICATE KEY UPDATE
                ${studentFields.map((field) => `${field}=VALUES(${field})`).join(',')},status=VALUES(status),central_updated_at=VALUES(central_updated_at),cached_at=VALUES(cached_at)`,
            [
                existing[0]?.local_student_id ?? randomUUID(),
                id,
                ...studentFields.map((field) => profile[field]),
                input.status,
                input.updated_at ?? null,
                nowISO(),
            ],
        );
    }

    for (const id of deleted_student_ids) {
        centralId(id);
        if (await acceptSnapshot(`student:${id}`, cursor)) {
            await ctx.run("UPDATE students SET status='inactive',cached_at=? WHERE central_student_id=?", [
                nowISO(),
                id,
            ]);
        }
    }
}
