import db from "../../config/db.js";
import { doesStudentMatchEligibility } from "../../../shared/kiosk-sync-contract.mjs";
import { formatAttendanceTime, groupRowsByKey } from "./eventFormatters.js";
import { EVENT_BASE_SELECT } from "./eventQueries.js";

function parseJsonStringArray(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) {
        return raw.filter((item) => typeof item === "string" && item.trim());
    }
    if (typeof raw === "string") {
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed)
                ? parsed.filter((item) => typeof item === "string" && item.trim())
                : [];
        } catch {
            return [];
        }
    }
    return [];
}

/** Fetch all events enriched with expected attendee counts, attendance logs, and certificates. */
export const getAllEvents = async () => {
    const [rows] = await db.query(
        `${EVENT_BASE_SELECT}
        ORDER BY e.event_date DESC, e.time_start DESC`
    );

    if (rows.length === 0) {
        return [];
    }

    const [[eligibilityRows], [eligibleStudents], [attendanceRows], [certificateRows]] =
        await Promise.all([
            db.query(`SELECT event_id, department, major_program, year_level FROM event_eligibility`),
            db.query(
                `SELECT id, department, major_program, year_level
                 FROM students
                 WHERE status IN ('active', 'approved')`
            ),
            db.query(
                `SELECT
                    ka.id,
                    ka.event_id,
                    ka.student_id AS student_pk,
                    ka.time_in,
                    s.student_id,
                    s.firstname,
                    s.middlename,
                    s.lastname
                 FROM kiosk_attendance ka
                 INNER JOIN students s
                    ON ka.student_id = s.id
                 ORDER BY ka.time_in DESC`
            ),
            db.query(
                `SELECT id, event_id, certificate_file
                 FROM certificates
                 ORDER BY created_at DESC`
            ),
        ]);

    const rulesByEvent = groupRowsByKey(eligibilityRows, "event_id");
    const attendanceByEvent = groupRowsByKey(attendanceRows, "event_id");
    const certificatesByEvent = groupRowsByKey(certificateRows, "event_id");

    return rows.map((event) => {
        const rules = rulesByEvent.get(event.id) || [];
        const expectedCount = eligibleStudents.filter((student) =>
            doesStudentMatchEligibility(student, rules)
        ).length;
        const eventAttendance = attendanceByEvent.get(event.id) || [];
        const eventCertificates = certificatesByEvent.get(event.id) || [];

        const latestAttendees = eventAttendance.slice(0, 5).map((item) => ({
            id: item.id,
            name: [item.firstname, item.middlename, item.lastname].filter(Boolean).join(" "),
            studentId: item.student_id,
            time: formatAttendanceTime(item.time_in),
        }));

        return {
            ...event,
            welcome_media_type: event.welcome_media_type || "none",
            welcome_video_url: event.welcome_video_url || null,
            welcome_slideshow_photos: parseJsonStringArray(event.welcome_slideshow_photos),
            guest_section_label: event.guest_section_label || null,
            eligibility: rules,
            registrations: expectedCount,
            expected_attendees: expectedCount,
            attendees: eventAttendance.length,
            certificates: eventCertificates.length,
            latest_attendees: latestAttendees,
            latest_certificate:
                eventCertificates[0]?.certificate_file || event.certificate_template || null,
        };
    });
};

/** Retrieve a single event with its eligibility rules and speaker list. */
export const getEventById = async (id) => {
    const [eventRows] = await db.query(
        `${EVENT_BASE_SELECT}
        WHERE e.id = ?`,
        [id]
    );

    if (eventRows.length === 0) {
        return null;
    }

    const [[eligibilityRows], [speakers]] = await Promise.all([
        db.query(
            `SELECT
                id,
                event_id,
                department,
                major_program,
                year_level
            FROM event_eligibility
            WHERE event_id = ?
            ORDER BY id ASC`,
            [id]
        ),
        db.query(
            `SELECT id, speaker_name AS name, speaker_photo AS photo,
                speaker_description AS description, speaker_order
             FROM event_speakers WHERE event_id = ? ORDER BY speaker_order, id`,
            [id]
        ),
    ]);

    const event = eventRows[0];
    return {
        ...event,
        welcome_media_type: event.welcome_media_type || "none",
        welcome_video_url: event.welcome_video_url || null,
        welcome_slideshow_photos: parseJsonStringArray(event.welcome_slideshow_photos),
        guest_section_label: event.guest_section_label || null,
        eligibility: eligibilityRows,
        speakers,
    };
};

/** Retrieve all eligibility rules configured for a specific event. */
export const getEventEligibility = async (eventId) => {
    const [rows] = await db.query(
        `SELECT
            id,
            event_id,
            department,
            major_program,
            year_level
        FROM event_eligibility
        WHERE event_id = ?
        ORDER BY id ASC`,
        [eventId]
    );

    return rows;
};
