import db from "../../config/db.js";

const EVENT_ADMIN_SELECT = `
    SELECT
        u.id,
        u.fullname,
        u.email,
        u.organization,
        u.status,
        u.must_change_password,
        u.created_at,
        (SELECT COUNT(*) FROM events e WHERE e.event_admin_id = u.id) AS assigned_events_count
    FROM users u
`;

/** List all Event Admin accounts ordered by newest first. */
export const getAllEventAdmins = async () => {
    const [rows] = await db.query(
        `${EVENT_ADMIN_SELECT}
         WHERE u.role = 'event_admin'
         ORDER BY u.id DESC`
    );

    return rows;
};

/** Retrieve a single Event Admin account along with its assigned events. */
export const getEventAdminById = async (id) => {
    const [rows] = await db.query(
        `${EVENT_ADMIN_SELECT}
         WHERE u.id = ? AND u.role = 'event_admin'
         LIMIT 1`,
        [id]
    );

    const admin = rows[0];
    if (!admin) {
        return null;
    }

    const [assignedEvents] = await db.query(
        `SELECT
            id,
            event_name,
            DATE_FORMAT(event_date, '%Y-%m-%d') AS event_date,
            status
         FROM events
         WHERE event_admin_id = ?
         ORDER BY event_date DESC`,
        [id]
    );

    return {
        ...admin,
        assigned_events: assignedEvents,
    };
};

/** Create or reactivate an Event Admin account and return its user ID. */
export const createEventAdmin = async ({ fullname, email, password, organization }) => {
    const [existingRows] = await db.query(
        `SELECT id, status
         FROM users
         WHERE email = ? AND role = 'event_admin'
         LIMIT 1`,
        [email]
    );

    const existingAdmin = existingRows[0];

    if (existingAdmin) {
        if (existingAdmin.status === "active") {
            const duplicateError = new Error("An account with that email already exists.");
            duplicateError.code = "ER_DUP_ENTRY";
            throw duplicateError;
        }

        await db.query(
            `UPDATE users
             SET fullname = ?,
                 password = ?,
                 organization = ?,
                 status = 'active',
                 must_change_password = 1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND role = 'event_admin'`,
            [fullname, password, organization, existingAdmin.id]
        );

        return existingAdmin.id;
    }

    const [result] = await db.query(
        `INSERT INTO users
            (fullname, email, password, role, organization, status, must_change_password)
         VALUES (?, ?, ?, 'event_admin', ?, 'active', 1)`,
        [fullname, email, password, organization]
    );

    return result.insertId;
};

/** Update an Event Admin's profile fields by ID. */
export const updateEventAdminById = async (id, { fullname, email, organization }) => {
    const [result] = await db.query(
        `UPDATE users
         SET fullname = ?,
             email = ?,
             organization = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND role = 'event_admin'`,
        [fullname, email, organization, id]
    );

    return result.affectedRows > 0;
};

/** Update an Event Admin's active/inactive status by ID. */
export const updateEventAdminStatusById = async (id, status) => {
    const [result] = await db.query(
        `UPDATE users
         SET status = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND role = 'event_admin'`,
        [status, id]
    );

    return result.affectedRows > 0;
};

/** Permanently delete an Event Admin when no events remain assigned to them. */
export const deleteEventAdminById = async (id) => {
    const [eventCountRows] = await db.query(
        `SELECT COUNT(*) AS count
         FROM events
         WHERE event_admin_id = ?`,
        [id]
    );

    if (Number(eventCountRows[0]?.count || 0) > 0) {
        const conflictError = new Error(
            "Cannot delete an Event Admin who is still assigned to existing events."
        );
        conflictError.code = "ADMIN_HAS_EVENTS";
        throw conflictError;
    }

    const [result] = await db.query(
        `DELETE FROM users
         WHERE id = ? AND role = 'event_admin'`,
        [id]
    );

    return result.affectedRows > 0;
};

/** Assign a batch of event IDs to a target Event Admin. */
export const assignEventsToEventAdmin = async (adminId, eventIds) => {
    if (!Array.isArray(eventIds) || eventIds.length === 0) {
        return 0;
    }

    const [result] = await db.query(
        `UPDATE events
         SET event_admin_id = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id IN (?)`,
        [adminId, eventIds]
    );

    return result.affectedRows;
};
