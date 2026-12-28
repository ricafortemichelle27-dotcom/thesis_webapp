import { centralId } from '../../../shared/kiosk-sync-contract.mjs';
import { eventFields, nowISO } from './constants.js';

/** Retrieve a cached central event along with its eligibility rules and speakers. */
export async function getEvent(ctx, id) {
    return ctx.transaction(async () => {
        const event = await ctx.get('SELECT * FROM events WHERE central_event_id = ?', [id]);
        if (!event) return undefined;
        return {
            ...event,
            eligibility: await ctx.all('SELECT * FROM event_eligibility WHERE central_event_id = ?', [id]),
            speakers: await ctx.all(
                'SELECT * FROM event_speakers WHERE central_event_id = ? ORDER BY speaker_order,central_speaker_id',
                [id],
            ),
        };
    });
}

/** Upsert cached central events, eligibility rules, and speakers within an active snapshot transaction. */
export async function applyEventSnapshots(ctx, acceptSnapshot, { events = [], deleted_event_ids = [], cursor }) {
    for (const input of events) {
        const id = centralId(input.id);
        if (!(await acceptSnapshot(`event:${id}`, cursor))) continue;
        if (!/^\d{4}-\d\d-\d\d$/.test(input.event_date) || !Array.isArray(input.eligibility) || !Array.isArray(input.speakers)) {
            throw new Error('Incomplete event snapshot');
        }
        await ctx.run(
            `INSERT INTO events(central_event_id,${eventFields.join(',')},central_updated_at,cached_at)
                VALUES (${Array(eventFields.length + 3).fill('?').join(',')}) ON DUPLICATE KEY UPDATE
                ${eventFields.map((field) => `${field}=VALUES(${field})`).join(',')},central_updated_at=VALUES(central_updated_at),cached_at=VALUES(cached_at)`,
            [id, ...eventFields.map((field) => input[field] ?? null), input.updated_at ?? null, nowISO()],
        );
        await ctx.run('DELETE FROM event_eligibility WHERE central_event_id = ?', [id]);
        await ctx.run('DELETE FROM event_speakers WHERE central_event_id = ?', [id]);
        for (const rule of input.eligibility) {
            await ctx.run('INSERT INTO event_eligibility VALUES (?,?,?,?,?)', [
                centralId(rule.id),
                id,
                rule.department,
                rule.major_program ?? null,
                rule.year_level ?? null,
            ]);
        }
        for (const speaker of input.speakers) {
            await ctx.run('INSERT INTO event_speakers VALUES (?,?,?,?,?,?)', [
                centralId(speaker.id),
                id,
                speaker.name ?? null,
                speaker.photo ?? null,
                speaker.description ?? null,
                speaker.speaker_order,
            ]);
        }
    }

    for (const id of deleted_event_ids) {
        centralId(id);
        if (await acceptSnapshot(`event:${id}`, cursor)) {
            await ctx.run("UPDATE events SET status='deleted',cached_at=? WHERE central_event_id=?", [
                nowISO(),
                id,
            ]);
        }
    }
}
