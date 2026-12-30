import {
    createCertificate,
    getAllCertificates,
    getApprovedEvents,
    getCertificatesByEvent,
    getEventCertificateRecipients,
    upsertCertificateDelivery,
} from "../../models/certificateModel.js";
import { getEventById } from "../../models/eventModel.js";
import { getStudentById } from "../../models/studentModel.js";
import {
    buildCertificateRecipientSummary,
    deliverEventCertificates,
    formatStudentFullName,
} from "../../services/certificates/certificateDeliveryService.js";
import { getRequestingUserId, getUserRoleById } from "../../utils/actorContext.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import {
    resolveCertificateAttachment,
    sendCertificateEmail,
} from "../../utils/mailer/certificateMailer.js";

async function authorizeEventCertificateAccess(req, res) {
    const requestingUserId = getRequestingUserId(req);
    if (!requestingUserId) {
        res.status(400).json({ message: "A requesting user is required." });
        return null;
    }

    const role = await getUserRoleById(requestingUserId);
    if (!["system_admin", "event_admin"].includes(role)) {
        res.status(403).json({
            message: "You are not authorized to manage event certificates.",
        });
        return null;
    }

    const numericEventId = Number(req.params.eventId);
    if (!Number.isInteger(numericEventId) || numericEventId <= 0) {
        res.status(400).json({ message: "A valid event ID is required." });
        return null;
    }

    const event = await getEventById(numericEventId);
    if (!event) {
        res.status(404).json({ message: "Event not found." });
        return null;
    }

    if (role === "event_admin" && Number(event.event_admin_id) !== Number(requestingUserId)) {
        res.status(403).json({
            message: "You are only authorized to manage certificates for your own events.",
        });
        return null;
    }

    return event;
}

/** List approved events visible to the requesting System Admin or Event Admin. */
export const getApprovedEventList = async (req, res) => {
    try {
        const requestingUserId = getRequestingUserId(req);
        if (!requestingUserId) {
            return res.status(400).json({ message: "A requesting user is required." });
        }

        const role = await getUserRoleById(requestingUserId);
        if (!["system_admin", "event_admin"].includes(role)) {
            return res.status(403).json({
                message: "You are not authorized to view certificate events.",
            });
        }

        const events = await getApprovedEvents(
            role === "event_admin" ? requestingUserId : null
        );
        return res.status(200).json({ events });
    } catch (error) {
        console.error("Get approved certificate events error:", error);
        return res.status(500).json({ message: "Failed to retrieve approved events." });
    }
};

/** Retrieve all generated certificates. */
export const getCertificates = async (req, res) => {
    try {
        const certificates = await getAllCertificates();
        return res.status(200).json({ certificates });
    } catch (error) {
        console.error("Get certificates error:", error);
        return res.status(500).json({ message: "Failed to retrieve certificates." });
    }
};

/** Retrieve certificates issued for a single event. */
export const getEventCertificates = async (req, res) => {
    try {
        const { eventId } = req.params;
        const certificates = await getCertificatesByEvent(eventId);
        return res.status(200).json({ certificates });
    } catch (error) {
        console.error("Get event certificates error:", error);
        return res.status(500).json({
            message: "Failed to retrieve event certificates.",
        });
    }
};

/** Retrieve attendance recipients and certificate email status for an approved event. */
export const getEventCertificateRecipientsHandler = async (req, res) => {
    try {
        const event = await authorizeEventCertificateAccess(req, res);
        if (!event) {
            return;
        }

        const rows = await getEventCertificateRecipients(event.id);
        return res.status(200).json(buildCertificateRecipientSummary(event, rows));
    } catch (error) {
        console.error("Get event certificate recipients error:", error);
        return res.status(500).json({
            message: "Failed to retrieve event certificate recipients.",
        });
    }
};

/** Email event PDF certificates to attendees with registered email addresses. */
export const sendEventCertificatesHandler = async (req, res) => {
    try {
        const event = await authorizeEventCertificateAccess(req, res);
        if (!event) {
            return;
        }

        if (event.status !== "approved") {
            return res.status(400).json({
                message: "Certificates can only be sent for approved events.",
            });
        }

        if (!Number(event.is_seminar)) {
            return res.status(400).json({
                message: "Certificates are only enabled for seminar events.",
            });
        }

        if (!event.certificate_template) {
            return res.status(400).json({
                message: "This event does not have a certificate template uploaded.",
            });
        }

        const outcome = await deliverEventCertificates({
            event,
            resend: Boolean(req.body?.resend),
        });

        if (outcome.sent > 0 || outcome.failed > 0) {
            publishLiveUpdate("certificates", {
                action: "sent",
                eventId: event.id,
            });
            publishLiveUpdate("events", {
                action: "certificates-sent",
                entityId: event.id,
            });
        }

        const message =
            outcome.sent > 0
                ? `Sent ${outcome.sent} certificate${outcome.sent === 1 ? "" : "s"} successfully.`
                : outcome.failed > 0
                  ? "Certificate email delivery failed for one or more recipients."
                  : outcome.totalAttendees === 0
                    ? "No attendees have checked in for this event yet."
                    : outcome.completedAttendance === 0
                      ? "No attendees have completed both Attendance IN and Attendance OUT yet."
                      : outcome.skippedNoEmail === outcome.completedAttendance
                        ? "No completed attendees have an email address on record."
                        : "All completed attendees with email addresses have already received their certificates.";

        return res.status(200).json({
            message,
            ...outcome,
        });
    } catch (error) {
        console.error("Send event certificates error:", error);
        return res.status(error?.code === "SMTP_NOT_CONFIGURED" ? 503 : 500).json({
            message: error?.message || "Failed to send event certificates.",
        });
    }
};

/** Persist a generated certificate record (and optionally email it) and notify SSE subscribers. */
export const generateCertificateRecord = async (req, res) => {
    try {
        const { eventId, studentId, certificateFile, sentTo, sendEmail } = req.body;
        if (!eventId || !studentId || !certificateFile) {
            return res.status(400).json({
                message: "eventId, studentId, and certificateFile are required.",
            });
        }

        const event = await getEventById(Number(eventId));
        if (!event) {
            return res.status(404).json({
                message: "Event not found for certificate record.",
            });
        }

        if (!Number(event.is_seminar)) {
            return res.status(400).json({
                message: "Certificates are only enabled for seminar events.",
            });
        }

        if (sendEmail === true && sentTo) {
            const student = await getStudentById(Number(studentId));

            if (!student) {
                return res.status(404).json({
                    message: "Student not found for certificate email.",
                });
            }

            const studentName = formatStudentFullName(student);
            const attachment = await resolveCertificateAttachment(
                certificateFile,
                event.event_name,
                studentName
            );
            await sendCertificateEmail({
                to: String(sentTo).trim(),
                studentName,
                studentId: student.student_id,
                eventName: event.event_name,
                eventDate: event.event_date,
                location: event.location || "—",
                attachment,
            });

            const certificateId = await upsertCertificateDelivery({
                eventId: Number(eventId),
                studentId: Number(studentId),
                certificateFile,
                sentTo: String(sentTo).trim(),
                status: "sent",
                sentAt: new Date(),
            });

            publishLiveUpdate("certificates", {
                action: "sent",
                entityId: certificateId,
                eventId: Number(eventId),
            });

            return res.status(201).json({
                message: "Certificate generated and emailed successfully.",
                certificateId,
            });
        }

        const certificateId = await createCertificate({
            eventId,
            studentId,
            certificateFile,
            sentTo,
        });

        publishLiveUpdate("certificates", {
            action: "created",
            entityId: certificateId,
            eventId: Number(eventId),
        });

        return res.status(201).json({
            message: "Certificate record created successfully.",
            certificateId,
        });
    } catch (error) {
        console.error("Create certificate error:", error);
        return res.status(500).json({
            message: "Failed to create certificate record.",
        });
    }
};
