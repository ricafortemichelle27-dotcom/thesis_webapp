import db from "../../config/db.js";
import { getActiveAcademicTerm } from "../../models/academicTermModel.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";

let isCleanupRunning = false;
let cleanupInitialTimer = null;
let cleanupIntervalTimer = null;

/** Return today's calendar date (`YYYY-MM-DD`) in the configured application timezone. */
export function getTodayInAppTimezone() {
    const timeZone = process.env.APP_TIMEZONE || "Asia/Manila";
    try {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).format(new Date());
    } catch {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Manila",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).format(new Date());
    }
}

async function deleteEndedSemesterEvents(term) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [eventRows] = await connection.query(
            `SELECT id FROM events WHERE event_date >= ? AND event_date <= ?`,
            [term.start_date, term.end_date]
        );
        const eventIds = eventRows.map((row) => row.id);
        let deletedEvents = 0;

        if (eventIds.length > 0) {
            await connection.query("DELETE FROM kiosk_attendance WHERE event_id IN (?)", [eventIds]);
            await connection.query("DELETE FROM certificates WHERE event_id IN (?)", [eventIds]);
            await connection.query("DELETE FROM event_eligibility WHERE event_id IN (?)", [eventIds]);
            await connection.query("DELETE FROM event_speakers WHERE event_id IN (?)", [eventIds]);
            const [result] = await connection.query("DELETE FROM events WHERE id IN (?)", [eventIds]);
            deletedEvents = result.affectedRows || eventIds.length;
        }

        await connection.query(
            "UPDATE academic_terms SET events_cleaned_at = CURRENT_TIMESTAMP WHERE id = ?",
            [term.id]
        );
        await connection.commit();

        publishLiveUpdate("events", { action: "term-cleanup", deletedEvents });
        if (deletedEvents > 0) {
            publishLiveUpdate("attendance", { action: "term-cleanup" });
            publishLiveUpdate("certificates", { action: "term-cleanup" });
        }
        publishLiveUpdate("academic-term", { action: "events-cleaned", deletedEvents });

        return deletedEvents;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function deleteGraduatingFourthYearStudents(term) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [studentRows] = await connection.query(
            `SELECT id FROM students WHERE LOWER(TRIM(COALESCE(year_level, ''))) IN ('4th year', '4th', '4')`
        );
        const studentIds = studentRows.map((row) => row.id);
        let deletedStudents = 0;

        if (studentIds.length > 0) {
            await connection.query("DELETE FROM certificates WHERE student_id IN (?)", [studentIds]);
            await connection.query("DELETE FROM kiosk_attendance WHERE student_id IN (?)", [studentIds]);
            const [result] = await connection.query("DELETE FROM students WHERE id IN (?)", [studentIds]);
            deletedStudents = result.affectedRows || studentIds.length;
        }

        await connection.query(
            "UPDATE academic_terms SET fourth_year_cleaned_at = CURRENT_TIMESTAMP WHERE id = ?",
            [term.id]
        );
        await connection.commit();

        publishLiveUpdate("students", { action: "year-end-cleanup", deletedStudents });
        if (deletedStudents > 0) {
            publishLiveUpdate("attendance", { action: "year-end-cleanup" });
            publishLiveUpdate("certificates", { action: "year-end-cleanup" });
        }
        publishLiveUpdate("academic-term", { action: "fourth-year-cleaned", deletedStudents });

        return deletedStudents;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

/**
 * Automatically delete events inside an ended semester, and delete all 4th Year
 * students once a 2nd Semester (School Year) has ended.
 */
export async function runAcademicTermCleanup({ todayDate = getTodayInAppTimezone() } = {}) {
    if (isCleanupRunning) {
        return {
            skipped: true,
            reason: "already_running",
            deletedEvents: 0,
            deletedStudents: 0,
        };
    }

    isCleanupRunning = true;
    try {
        const term = await getActiveAcademicTerm();
        if (!term) {
            return {
                skipped: true,
                reason: "no_term",
                deletedEvents: 0,
                deletedStudents: 0,
            };
        }

        if (todayDate <= term.end_date) {
            return {
                skipped: false,
                termEnded: false,
                deletedEvents: 0,
                deletedStudents: 0,
            };
        }

        let deletedEvents = 0;
        let deletedStudents = 0;

        if (!term.events_cleaned_at) {
            deletedEvents = await deleteEndedSemesterEvents(term);
        }

        if (term.semester === "2nd Semester" && !term.fourth_year_cleaned_at) {
            deletedStudents = await deleteGraduatingFourthYearStudents(term);
        }

        return {
            skipped: false,
            termEnded: true,
            deletedEvents,
            deletedStudents,
        };
    } finally {
        isCleanupRunning = false;
    }
}

/** Start a background worker that checks for ended semesters / school years periodically. */
export function startAcademicTermCleanupWorker({
    initialDelayMs = 8000,
    intervalMs = 15 * 60_000,
} = {}) {
    if (cleanupInitialTimer || cleanupIntervalTimer) {
        return;
    }

    const run = () => {
        void runAcademicTermCleanup().catch((error) => {
            console.error("Academic term cleanup failed:", error);
        });
    };

    cleanupInitialTimer = setTimeout(run, initialDelayMs);
    cleanupInitialTimer.unref?.();

    cleanupIntervalTimer = setInterval(run, intervalMs);
    cleanupIntervalTimer.unref?.();
}
