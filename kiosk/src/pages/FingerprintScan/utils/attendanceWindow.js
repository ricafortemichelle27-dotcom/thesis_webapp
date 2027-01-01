import { CHECKOUT_LEAD_MS, toDateTime, toEndOfDay } from "../../../utils/eventSchedule.js";
import { isAlwaysOpenTestEvent } from "../../../utils/testingEvent.js";

/**
 * Extracts and validates the five schedule boundary timestamps used by attendance scanning.
 */
export function getAttendanceWindow(event) {
    const rawDate = event?.date || event?.eventDate;
    const datePart = String(rawDate || "").match(/^\d{4}-\d{2}-\d{2}/)?.[0] || "";
    if (!datePart) return null;

    const regularStart = toDateTime(datePart, event?.attendanceStartTime);
    const regularEnd = toDateTime(datePart, event?.attendanceEndTime);
    const eventStart = toDateTime(datePart, event?.startTime);
    const rawEventEnd = toDateTime(datePart, event?.endTime);
    const rawLateEnd = toDateTime(datePart, event?.lateCutoffTime);
    const dayMs = 24 * 60 * 60 * 1000;
    const eventEnd =
        rawEventEnd !== null && eventStart !== null && rawEventEnd <= eventStart
            ? rawEventEnd + dayMs
            : rawEventEnd;
    const lateEnd =
        rawLateEnd !== null && eventStart !== null && rawLateEnd <= eventStart
            ? rawLateEnd + dayMs
            : rawLateEnd;

    const valid =
        [regularStart, regularEnd, eventStart, eventEnd, lateEnd].every(Number.isFinite) &&
        regularStart <= regularEnd &&
        regularEnd <= eventStart &&
        eventStart < lateEnd &&
        lateEnd <= eventEnd;

    const eventDayEnd = toEndOfDay(datePart);
    const checkoutEnd = valid ? Math.max(eventDayEnd ?? eventEnd, eventEnd) : null;

    return valid ? { regularStart, regularEnd, eventStart, eventEnd, lateEnd, checkoutEnd } : null;
}

/**
 * Validates student details or event attendance window preconditions before starting a scan.
 */
export function validateScanPreconditions({
    scanMode,
    studentProfile,
    eventId,
    eventData,
    attendanceMode,
    now = Date.now(),
}) {
    if (scanMode === "enrollment") {
        if (
            !studentProfile?.student_id ||
            !studentProfile?.firstname ||
            !studentProfile?.lastname ||
            !studentProfile?.department
        ) {
            return {
                ok: false,
                state: "system-error",
                feedback:
                    "Student registration details are incomplete. Return to Registration and try again.",
            };
        }
        return { ok: true };
    }

    if (eventId && eventData && isAlwaysOpenTestEvent(eventData)) {
        if (["in", "late-in", "out"].includes(attendanceMode)) {
            return { ok: true };
        }
        return {
            ok: false,
            state: "system-error",
            feedback: "Unknown attendance action.",
        };
    }

    const schedule = getAttendanceWindow(eventData);
    if (!eventId || !eventData || !schedule) {
        return {
            ok: false,
            state: "system-error",
            feedback:
                "Event schedule is missing or invalid. Return to Events and choose a configured event.",
        };
    }

    if (attendanceMode === "out") {
        const checkoutStart = Math.max(schedule.eventStart, schedule.eventEnd - CHECKOUT_LEAD_MS);
        if (now < checkoutStart) {
            return {
                ok: false,
                state: "not-eligible",
                feedback: "Attendance OUT opens 30 minutes before the scheduled end of the event.",
            };
        }
        if (now > schedule.checkoutEnd) {
            return {
                ok: false,
                state: "not-eligible",
                feedback: "Attendance OUT is closed (available only until the end of the event day).",
            };
        }
        return { ok: true };
    }

    if (attendanceMode === "late-in") {
        if (now < schedule.eventStart || now >= schedule.lateEnd) {
            return {
                ok: false,
                state: "not-eligible",
                feedback: "Late attendance window is closed or has not started.",
            };
        }
        return { ok: true };
    }

    if (attendanceMode === "in") {
        if (now < schedule.regularStart || now >= schedule.regularEnd) {
            return {
                ok: false,
                state: "not-eligible",
                feedback: "Regular Attendance IN window is closed or has not started.",
            };
        }
        return { ok: true };
    }

    return {
        ok: false,
        state: "system-error",
        feedback: "Unknown attendance action.",
    };
}

/**
 * Maps scanner session failure payloads to the corresponding kiosk UI state key.
 */
export function resolveFailedScanState({ scanMode, errorCode, message }) {
    if (scanMode === "attendance") {
        if (errorCode === "NOT_RECOGNIZED") return "not-recognized";
        if (errorCode === "NOT_ELIGIBLE") return "not-eligible";
        return "scan-failed";
    }

    return /already enrolled|already has that finger|usable fingerprint|not match|cancelled/i.test(
        message || ""
    )
        ? "scan-failed"
        : "system-error";
}

const ATTENDANCE_SUBTITLES = {
    out: "Attendance OUT — scan your fingerprint to check out.",
    "late-in": "Late Attendance IN — scan your fingerprint to check in.",
};

/**
 * Returns the instruction subtitle shown below the page heading.
 */
export function getScanSubtitle(scanMode, attendanceMode) {
    if (scanMode === "attendance") {
        return (
            ATTENDANCE_SUBTITLES[attendanceMode] ||
            "Attendance IN — scan your fingerprint to check in."
        );
    }
    return "Enroll your fingerprint to complete registration.";
}

/**
 * Returns the display title for the active event when present.
 */
export function getEventTitle(eventData) {
    if (!eventData) return "";
    return eventData.title || eventData.name || "";
}
