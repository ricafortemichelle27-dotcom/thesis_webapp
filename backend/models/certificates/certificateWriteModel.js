import db from "../../config/db.js";

/** Insert a generated certificate record and return its inserted ID. */
export const createCertificate = async ({
    eventId,
    studentId,
    certificateFile,
    sentTo,
}) => {
    const [result] = await db.query(
        `
        INSERT INTO certificates (
            event_id,
            student_id,
            certificate_file,
            sent_to,
            status
        )
        VALUES (?, ?, ?, ?, 'generated')
    `,
        [eventId, studentId, certificateFile, sentTo]
    );

    return result.insertId;
};

/** Insert or update the latest certificate delivery status row for a student and event. */
export const upsertCertificateDelivery = async ({
    eventId,
    studentId,
    certificateFile,
    sentTo,
    status,
    sentAt = null,
}) => {
    const [[existing]] = await db.query(
        `SELECT id
         FROM certificates
         WHERE event_id = ? AND student_id = ?
         ORDER BY id DESC
         LIMIT 1`,
        [eventId, studentId]
    );

    if (existing) {
        await db.query(
            `UPDATE certificates
             SET certificate_file = ?,
                 sent_to = ?,
                 status = ?,
                 sent_at = ?
             WHERE id = ?`,
            [certificateFile, sentTo || null, status, sentAt, existing.id]
        );
        return existing.id;
    }

    const [result] = await db.query(
        `INSERT INTO certificates (
            event_id,
            student_id,
            certificate_file,
            sent_to,
            status,
            sent_at
        )
        VALUES (?, ?, ?, ?, ?, ?)`,
        [eventId, studentId, certificateFile, sentTo || null, status, sentAt]
    );

    return result.insertId;
};
