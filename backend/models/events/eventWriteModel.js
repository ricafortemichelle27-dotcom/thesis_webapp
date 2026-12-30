import db from "../../config/db.js";

/** Insert a new event record and return its inserted ID. */
export const createEvent = async ({
    event_name,
    is_seminar,
    event_admin_id,
    event_date,
    time_start,
    time_end,
    location,
    letter_of_approval,
    certificate_template,
    status,
}) => {
    const [result] = await db.query(
        `INSERT INTO events
        (
            event_name,
            is_seminar,
            event_admin_id,
            event_date,
            time_start,
            time_end,
            location,
            letter_of_approval,
            certificate_template,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            event_name,
            is_seminar ? 1 : 0,
            event_admin_id,
            event_date,
            time_start,
            time_end,
            location || null,
            letter_of_approval || null,
            is_seminar ? certificate_template || null : null,
            status || "pending",
        ]
    );

    return result.insertId;
};

/** Insert an eligibility rule for an event and return its inserted ID. */
export const createEventEligibility = async ({
    event_id,
    department,
    major_program,
    year_level,
}) => {
    const [result] = await db.query(
        `INSERT INTO event_eligibility
        (
            event_id,
            department,
            major_program,
            year_level
        )
        VALUES (?, ?, ?, ?)`,
        [event_id, department, major_program || null, year_level || null]
    );

    return result.insertId;
};

/** Update an event and optionally replace its eligibility rules inside one transaction. */
export const updateEventById = async ({
    id,
    event_name,
    is_seminar,
    event_admin_id,
    event_date,
    time_start,
    time_end,
    location,
    letter_of_approval,
    certificate_template,
    status,
    decline_reason,
    eligibility,
}) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [result] = await connection.query(
            `UPDATE events
            SET
                event_name = ?,
                is_seminar = ?,
                event_admin_id = ?,
                event_date = ?,
                time_start = ?,
                time_end = ?,
                location = ?,
                letter_of_approval = ?,
                certificate_template = ?,
                status = ?,
                decline_reason = ?
            WHERE id = ?`,
            [
                event_name,
                is_seminar ? 1 : 0,
                event_admin_id,
                event_date,
                time_start,
                time_end,
                location || null,
                letter_of_approval || null,
                is_seminar ? certificate_template || null : null,
                status || "pending",
                decline_reason || null,
                id,
            ]
        );

        if (eligibility !== undefined) {
            await connection.query("DELETE FROM event_eligibility WHERE event_id = ?", [id]);
            for (const rule of eligibility) {
                await connection.query(
                    `INSERT INTO event_eligibility
                        (event_id, department, major_program, year_level) VALUES (?, ?, ?, ?)`,
                    [id, rule.department, rule.major_program || null, rule.year_level || null]
                );
            }
        }
        await connection.commit();
        return result.affectedRows;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

/** Delete an event by ID. */
export const deleteEventById = async (id) => {
    const [result] = await db.query(
        `DELETE FROM events
        WHERE id = ?`,
        [id]
    );

    return result.affectedRows;
};

/** Delete all eligibility rules associated with an event ID. */
export const deleteEventEligibilityByEventId = async (eventId) => {
    const [result] = await db.query(
        `DELETE FROM event_eligibility
        WHERE event_id = ?`,
        [eventId]
    );

    return result.affectedRows;
};
