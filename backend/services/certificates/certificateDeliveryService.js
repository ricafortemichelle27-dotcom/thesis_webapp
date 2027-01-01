import {
    getEventCertificateRecipientByStudent,
    getPendingAutoCertificateDeliveries,
    getPendingAutoCertificateEventsForStudent,
    upsertCertificateDelivery,
} from "../../models/certificateModel.js";
import { getEventById } from "../../models/eventModel.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { sendCertificateEmail } from "../../utils/mailer/certificateMailer.js";
import { createMailTransport } from "../../utils/mailer/transport.js";
import {
    generatePersonalizedCertificatePdf,
    loadCertificateTemplateBytes,
} from "./certificatePdfGenerator.js";

const inFlightDeliveries = new Set();
let isSweepRunning = false;
let workerTimer = null;
let workerInitialTimer = null;

/** Format a student record's display name consistently across certificate outputs. */
export function formatStudentFullName(student) {
    return [student?.firstname, student?.middlename, student?.lastname, student?.suffix]
        .filter(Boolean)
        .join(" ");
}

/** Return true only when both Attendance IN and Attendance OUT timestamps are recorded. */
export function hasCompletedAttendance(row) {
    return Boolean(row?.time_in && row?.time_out);
}

/** Build structured recipient list and summary metrics for an approved event. */
export function buildCertificateRecipientSummary(event, rows) {
    const recipients = rows.map((row) => {
        const email = typeof row.email === "string" && row.email.trim() ? row.email.trim() : null;
        const certificateStatus = row.certificate_status || "not_sent";
        const attendanceCompleted = hasCompletedAttendance(row);
        return {
            studentPk: row.student_pk,
            studentId: row.student_id,
            studentName: formatStudentFullName(row),
            email,
            department: row.department,
            majorProgram: row.major_program,
            yearLevel: row.year_level,
            timeIn: row.time_in,
            timeOut: row.time_out,
            attendanceCompleted,
            certificateStatus,
            sentTo: row.sent_to || null,
            sentAt: row.sent_at || null,
        };
    });

    const completed = recipients.filter((item) => item.attendanceCompleted);
    const incompleteAttendance = recipients.length - completed.length;
    const withEmail = completed.filter((item) => Boolean(item.email));
    const missingEmail = completed.length - withEmail.length;
    const sentCount = recipients.filter((item) => item.certificateStatus === "sent").length;
    const failedCount = recipients.filter((item) => item.certificateStatus === "failed").length;
    const pendingCount = withEmail.filter((item) => item.certificateStatus !== "sent").length;

    return {
        event: {
            id: event.id,
            eventName: event.event_name,
            eventDate: event.event_date,
            location: event.location || "—",
            isSeminar: Boolean(Number(event.is_seminar)),
            hasTemplate: Boolean(event.certificate_template),
        },
        summary: {
            totalAttendees: recipients.length,
            completedAttendance: completed.length,
            incompleteAttendance,
            withEmail: withEmail.length,
            missingEmail,
            sentCount,
            pendingCount,
            failedCount,
        },
        recipients,
    };
}

/**
 * Automatically generate and email a personalized certificate PDF when a student completes
 * Attendance OUT for an approved seminar event that has a certificate template uploaded.
 */
export async function autoDeliverCertificateOnCheckout({ eventId, studentId }) {
    const deliveryKey = `${Number(eventId)}:${Number(studentId)}`;
    if (inFlightDeliveries.has(deliveryKey)) {
        return { skipped: true, reason: "in_flight" };
    }

    inFlightDeliveries.add(deliveryKey);
    try {
        const event = await getEventById(eventId);
        if (!event || event.status !== "approved" || !Number(event.is_seminar) || !event.certificate_template) {
            return {
                skipped: true,
                reason: !event || event.status !== "approved"
                    ? "no_template_or_unapproved"
                    : !Number(event.is_seminar)
                        ? "not_a_seminar"
                        : "no_template_or_unapproved",
            };
        }

        const row = await getEventCertificateRecipientByStudent(eventId, studentId);
        if (!row || !hasCompletedAttendance(row)) {
            return { skipped: true, reason: "incomplete_attendance" };
        }

        if (row.certificate_status === "sent") {
            return { skipped: true, reason: "already_sent" };
        }

        const recipientEmail =
            typeof row.email === "string" && row.email.trim() ? row.email.trim() : null;
        if (!recipientEmail) {
            return { skipped: true, reason: "no_email" };
        }

        const studentName = formatStudentFullName(row);
        try {
            const templateBytes = await loadCertificateTemplateBytes(event.certificate_template);
            const attachment = await generatePersonalizedCertificatePdf({
                templateBytes,
                studentName,
                eventName: event.event_name,
            });

            await sendCertificateEmail({
                to: recipientEmail,
                studentName,
                studentId: row.student_id,
                eventName: event.event_name,
                eventDate: event.event_date,
                location: event.location || "—",
                attachment,
            });

            await upsertCertificateDelivery({
                eventId: event.id,
                studentId: row.student_pk,
                certificateFile: event.certificate_template,
                sentTo: recipientEmail,
                status: "sent",
                sentAt: new Date(),
            });

            publishLiveUpdate("certificates", {
                action: "auto-sent",
                eventId: event.id,
                studentId: row.student_pk,
            });
            publishLiveUpdate("events", {
                action: "certificates-sent",
                entityId: event.id,
            });

            return { skipped: false, status: "sent", sentTo: recipientEmail };
        } catch (error) {
            await upsertCertificateDelivery({
                eventId: event.id,
                studentId: row.student_pk,
                certificateFile: event.certificate_template,
                sentTo: recipientEmail,
                status: "failed",
                sentAt: null,
            });

            publishLiveUpdate("certificates", {
                action: "auto-failed",
                eventId: event.id,
                studentId: row.student_pk,
            });
            console.error("Auto certificate delivery failed:", error);
            return {
                skipped: false,
                status: "failed",
                error: error?.message || "Failed to send email.",
            };
        }
    } finally {
        inFlightDeliveries.delete(deliveryKey);
    }
}

/**
 * Automatically send any pending completed-attendance seminar certificates for a student
 * (for example, right after a student's email address is added or updated).
 */
export async function autoDeliverPendingCertificatesForStudent(studentId) {
    if (!createMailTransport()) {
        return { skipped: true, reason: "smtp_not_configured", processed: 0, sent: 0, failed: 0 };
    }

    const rows = await getPendingAutoCertificateEventsForStudent(studentId);
    let sent = 0;
    let failed = 0;
    const results = [];

    for (const row of rows) {
        const outcome = await autoDeliverCertificateOnCheckout({
            eventId: row.event_id,
            studentId: row.student_id,
        });
        results.push({ eventId: row.event_id, studentId: row.student_id, ...outcome });
        if (outcome.status === "sent") sent += 1;
        if (outcome.status === "failed") failed += 1;
    }

    return {
        skipped: false,
        processed: rows.length,
        sent,
        failed,
        results,
    };
}

/**
 * Sweep completed seminar attendance rows that have no certificate delivery record yet
 * and automatically email personalized certificates.
 */
export async function autoDeliverPendingCertificates({ limit = 25 } = {}) {
    if (isSweepRunning) {
        return { skipped: true, reason: "already_running", processed: 0, sent: 0, failed: 0, results: [] };
    }
    if (!createMailTransport()) {
        return { skipped: true, reason: "smtp_not_configured", processed: 0, sent: 0, failed: 0, results: [] };
    }

    isSweepRunning = true;
    try {
        const rows = await getPendingAutoCertificateDeliveries(limit);
        let sent = 0;
        let failed = 0;
        const results = [];

        for (const row of rows) {
            const outcome = await autoDeliverCertificateOnCheckout({
                eventId: row.event_id,
                studentId: row.student_id,
            });
            results.push({ eventId: row.event_id, studentId: row.student_id, ...outcome });
            if (outcome.status === "sent") sent += 1;
            if (outcome.status === "failed") failed += 1;
        }

        return {
            skipped: false,
            processed: rows.length,
            sent,
            failed,
            results,
        };
    } finally {
        isSweepRunning = false;
    }
}

/**
 * Start a lightweight background worker that delivers any missed seminar certificates
 * after server startup and periodically thereafter.
 */
export function startAutoCertificateDeliveryWorker({
    initialDelayMs = 5000,
    intervalMs = 60_000,
} = {}) {
    if (workerInitialTimer || workerTimer) {
        return;
    }

    const runSweep = () => {
        void autoDeliverPendingCertificates().catch((error) => {
            console.error("Auto certificate delivery sweep failed:", error);
        });
    };

    workerInitialTimer = setTimeout(runSweep, initialDelayMs);
    workerInitialTimer.unref?.();

    workerTimer = setInterval(runSweep, intervalMs);
    workerTimer.unref?.();
}
