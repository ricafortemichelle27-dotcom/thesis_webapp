import {
    getEventCertificateRecipientByStudent,
    getEventCertificateRecipients,
    upsertCertificateDelivery,
} from "../../models/certificateModel.js";
import { getEventById } from "../../models/eventModel.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { sendCertificateEmail } from "../../utils/mailer/certificateMailer.js";
import {
    generatePersonalizedCertificatePdf,
    loadCertificateTemplateBytes,
} from "./certificatePdfGenerator.js";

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

/** Send personalized PDF event certificates via real SMTP to attendees who completed IN & OUT. */
export async function deliverEventCertificates({ event, resend = false }) {
    if (event?.status !== "approved") {
        throw new Error("Certificates can only be sent for approved events.");
    }

    if (!Number(event.is_seminar)) {
        throw new Error("Certificates are only enabled for seminar events.");
    }

    if (!event.certificate_template) {
        throw new Error("This event does not have a certificate template uploaded.");
    }

    const rows = await getEventCertificateRecipients(event.id);
    const completedAttendance = rows.filter(hasCompletedAttendance).length;
    const deliverable = rows.filter((row) => {
        if (!hasCompletedAttendance(row)) return false;
        const hasEmail = typeof row.email === "string" && row.email.trim();
        if (!hasEmail) return false;
        return resend || row.certificate_status !== "sent";
    });

    const templateBytes =
        deliverable.length > 0
            ? await loadCertificateTemplateBytes(event.certificate_template)
            : null;

    let sent = 0;
    let failed = 0;
    let alreadySent = 0;
    let skippedNoEmail = 0;
    let skippedIncompleteAttendance = 0;
    const results = [];

    for (const row of rows) {
        const studentName = formatStudentFullName(row);
        const recipientEmail =
            typeof row.email === "string" && row.email.trim() ? row.email.trim() : null;

        if (!hasCompletedAttendance(row)) {
            skippedIncompleteAttendance += 1;
            results.push({
                studentPk: row.student_pk,
                studentId: row.student_id,
                studentName,
                email: recipientEmail,
                status: "skipped_incomplete_attendance",
            });
            continue;
        }

        if (!recipientEmail) {
            skippedNoEmail += 1;
            results.push({
                studentPk: row.student_pk,
                studentId: row.student_id,
                studentName,
                email: null,
                status: "skipped_no_email",
            });
            continue;
        }

        if (!resend && row.certificate_status === "sent") {
            alreadySent += 1;
            results.push({
                studentPk: row.student_pk,
                studentId: row.student_id,
                studentName,
                email: recipientEmail,
                status: "already_sent",
            });
            continue;
        }

        try {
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

            sent += 1;
            results.push({
                studentPk: row.student_pk,
                studentId: row.student_id,
                studentName,
                email: recipientEmail,
                status: "sent",
            });
        } catch (error) {
            await upsertCertificateDelivery({
                eventId: event.id,
                studentId: row.student_pk,
                certificateFile: event.certificate_template,
                sentTo: recipientEmail,
                status: "failed",
                sentAt: null,
            });

            failed += 1;
            results.push({
                studentPk: row.student_pk,
                studentId: row.student_id,
                studentName,
                email: recipientEmail,
                status: "failed",
                error: error?.message || "Failed to send email.",
            });
        }
    }

    return {
        totalAttendees: rows.length,
        completedAttendance,
        sent,
        failed,
        alreadySent,
        skippedNoEmail,
        skippedIncompleteAttendance,
        results,
    };
}

/**
 * Automatically generate and email a personalized certificate PDF when a student completes
 * Attendance OUT for an approved event that has a certificate template uploaded.
 */
export async function autoDeliverCertificateOnCheckout({ eventId, studentId }) {
    const event = await getEventById(eventId);
    if (!event || event.status !== "approved" || !Number(event.is_seminar) || !event.certificate_template) {
        return { skipped: true, reason: !event || event.status !== "approved" ? "no_template_or_unapproved" : !Number(event.is_seminar) ? "not_a_seminar" : "no_template_or_unapproved" };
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
}
