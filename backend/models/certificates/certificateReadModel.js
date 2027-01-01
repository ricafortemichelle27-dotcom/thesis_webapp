import db from "../../config/db.js";

const CERTIFICATE_LIST_SELECT = `
    SELECT
        c.id,
        c.event_id,
        c.student_id,
        c.certificate_file,
        c.sent_to,
        c.sent_at,
        c.status,
        c.created_at,
        e.event_name,
        CONCAT(
            s.firstname,
            ' ',
            s.middlename,
            ' ',
            s.lastname
        ) AS student_name
    FROM certificates c
    INNER JOIN events e
        ON c.event_id = e.id
    INNER JOIN students s
        ON c.student_id = s.id
`;

const RECIPIENT_SELECT_COLUMNS = `
    SELECT
        ka.event_id,
        s.id AS student_pk,
        s.student_id,
        s.firstname,
        s.middlename,
        s.lastname,
        s.suffix,
        s.email,
        s.department,
        s.major_program,
        s.year_level,
        DATE_FORMAT(ka.time_in, '%Y-%m-%d %H:%i:%s') AS time_in,
        DATE_FORMAT(ka.time_out, '%Y-%m-%d %H:%i:%s') AS time_out,
        c.id AS certificate_id,
        c.status AS certificate_status,
        c.sent_to,
        c.sent_at
    FROM kiosk_attendance ka
    INNER JOIN students s
        ON ka.student_id = s.id
    LEFT JOIN (
        SELECT event_id, student_id, MAX(id) AS latest_id
        FROM certificates
        GROUP BY event_id, student_id
    ) lc
        ON lc.event_id = ka.event_id
       AND lc.student_id = ka.student_id
    LEFT JOIN certificates c
        ON c.id = lc.latest_id
`;

/** List approved events available for certificate generation, optionally filtered by admin. */
export const getApprovedEvents = async (eventAdminId = null) => {
    const params = [];
    let ownershipClause = "";

    if (eventAdminId !== null) {
        ownershipClause = "AND e.event_admin_id = ?";
        params.push(eventAdminId);
    }

    const [rows] = await db.query(
        `
        SELECT
            e.id,
            e.event_name,
            e.is_seminar,
            DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
            e.time_start,
            e.time_end,
            e.certificate_template,
            e.event_admin_id,
            (SELECT COUNT(*) FROM certificates c WHERE c.event_id = e.id AND c.status = 'sent') AS certificates_sent,
            (SELECT COUNT(*) FROM kiosk_attendance ka WHERE ka.event_id = e.id) AS attendees_count,
            (SELECT COUNT(*) FROM kiosk_attendance ka WHERE ka.event_id = e.id AND ka.time_in IS NOT NULL AND ka.time_out IS NOT NULL) AS eligible_attendees_count
        FROM events e
        WHERE e.status = 'approved'
          AND e.is_seminar = 1
        ${ownershipClause}
        ORDER BY e.event_date DESC
    `,
        params
    );

    return rows;
};

/** Retrieve all generated certificates ordered by newest first. */
export const getAllCertificates = async () => {
    const [rows] = await db.query(`
        ${CERTIFICATE_LIST_SELECT}
        ORDER BY c.created_at DESC
    `);

    return rows;
};

/** Retrieve all certificates associated with a specific event. */
export const getCertificatesByEvent = async (eventId) => {
    const [rows] = await db.query(
        `
        ${CERTIFICATE_LIST_SELECT}
        WHERE c.event_id = ?
        ORDER BY c.created_at DESC
    `,
        [eventId]
    );

    return rows;
};

/** Retrieve attendees for an event joined with their latest certificate delivery record. */
export const getEventCertificateRecipients = async (eventId) => {
    const [rows] = await db.query(
        `
        ${RECIPIENT_SELECT_COLUMNS}
        WHERE ka.event_id = ?
        ORDER BY s.lastname ASC, s.firstname ASC
    `,
        [eventId]
    );

    return rows;
};

/** Retrieve a single attendee's attendance and latest certificate delivery record for an event. */
export const getEventCertificateRecipientByStudent = async (eventId, studentId) => {
    const [[row]] = await db.query(
        `
        ${RECIPIENT_SELECT_COLUMNS}
        WHERE ka.event_id = ?
          AND ka.student_id = ?
        LIMIT 1
    `,
        [eventId, studentId]
    );

    return row || null;
};

/**
 * Retrieve completed seminar attendance rows that have a template and email address
 * but no certificate delivery record yet (TiDB v8-safe derived MAX(id) join).
 */
export const getPendingAutoCertificateDeliveries = async (limit = 25) => {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(Number(limit) || 25)));
    const [rows] = await db.query(
        `
        SELECT
            ka.event_id,
            ka.student_id
        FROM kiosk_attendance ka
        INNER JOIN events e
            ON e.id = ka.event_id
        INNER JOIN students s
            ON s.id = ka.student_id
        LEFT JOIN (
            SELECT event_id, student_id, MAX(id) AS latest_id
            FROM certificates
            GROUP BY event_id, student_id
        ) lc
            ON lc.event_id = ka.event_id
           AND lc.student_id = ka.student_id
        LEFT JOIN certificates c
            ON c.id = lc.latest_id
        WHERE e.status = 'approved'
          AND e.is_seminar = 1
          AND e.certificate_template IS NOT NULL
          AND TRIM(e.certificate_template) <> ''
          AND ka.time_in IS NOT NULL
          AND ka.time_out IS NOT NULL
          AND s.email IS NOT NULL
          AND TRIM(s.email) <> ''
          AND c.id IS NULL
        ORDER BY ka.time_out ASC
        LIMIT ?
    `,
        [safeLimit]
    );

    return rows;
};

/**
 * Retrieve completed seminar attendance rows for one student where no sent certificate
 * record exists yet (used to catch up automatically when a student's email is added/updated).
 */
export const getPendingAutoCertificateEventsForStudent = async (studentId) => {
    const [rows] = await db.query(
        `
        SELECT
            ka.event_id,
            ka.student_id
        FROM kiosk_attendance ka
        INNER JOIN events e
            ON e.id = ka.event_id
        INNER JOIN students s
            ON s.id = ka.student_id
        LEFT JOIN (
            SELECT event_id, student_id, MAX(id) AS latest_id
            FROM certificates
            GROUP BY event_id, student_id
        ) lc
            ON lc.event_id = ka.event_id
           AND lc.student_id = ka.student_id
        LEFT JOIN certificates c
            ON c.id = lc.latest_id
        WHERE ka.student_id = ?
          AND e.status = 'approved'
          AND e.is_seminar = 1
          AND e.certificate_template IS NOT NULL
          AND TRIM(e.certificate_template) <> ''
          AND ka.time_in IS NOT NULL
          AND ka.time_out IS NOT NULL
          AND s.email IS NOT NULL
          AND TRIM(s.email) <> ''
          AND (c.id IS NULL OR c.status <> 'sent')
        ORDER BY ka.time_out ASC
    `,
        [studentId]
    );

    return rows;
};
