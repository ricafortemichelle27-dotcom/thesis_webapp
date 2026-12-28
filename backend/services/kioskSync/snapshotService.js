import { studentFields } from "../../../shared/kiosk-sync-contract.mjs";

/** Build a consistent point-in-time snapshot of requested student and event records for a kiosk. */
export async function selectedSnapshot(pool, { student_ids, event_ids }) {
    const connection = await pool.getConnection();
    try {
        await connection.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
        await connection.query("START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY");
        const cursor = new Date().toISOString();
        const [students] = student_ids.length
            ? await connection.query(
                  `SELECT id,${studentFields.join(",")},
                    CASE WHEN status IN ('active', 'approved', 'pending') THEN 'active' ELSE 'inactive' END AS status,
                    DATE_FORMAT(updated_at,'%Y-%m-%d %H:%i:%s') AS updated_at FROM students WHERE id IN (?)`,
                  [student_ids]
              )
            : [[]];
        const [events] = event_ids.length
            ? await connection.query(
                  `SELECT id,event_name,DATE_FORMAT(event_date,'%Y-%m-%d') AS event_date,
                    time_start,time_end,location,status,event_description,
                    CASE WHEN LOWER(kiosk_theme_mode) = 'custom' THEN 'custom' ELSE 'wis' END AS kiosk_theme_mode,
                    event_logo,background_display_photo,photobooth_start,photobooth_end,
                    DATE_FORMAT(updated_at,'%Y-%m-%d %H:%i:%s') AS updated_at FROM events WHERE id IN (?)`,
                  [event_ids]
              )
            : [[]];
        for (const event of events) {
            [event.eligibility] = await connection.query(
                "SELECT id,department,major_program,year_level FROM event_eligibility WHERE event_id=? ORDER BY id",
                [event.id]
            );
            [event.speakers] = await connection.query(
                `SELECT id,speaker_name AS name,speaker_photo AS photo,speaker_description AS description,speaker_order
                    FROM event_speakers WHERE event_id=? ORDER BY speaker_order,id`,
                [event.id]
            );
        }
        await connection.commit();
        return {
            students,
            events,
            deleted_student_ids: student_ids.filter((id) => !students.some((s) => s.id === id)),
            deleted_event_ids: event_ids.filter((id) => !events.some((e) => e.id === id)),
            cursor,
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}
