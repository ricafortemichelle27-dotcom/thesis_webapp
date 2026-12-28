import {
    generatePersonalizedCertificatePdf,
    loadCertificateTemplateBytes,
} from "../../services/certificates/certificatePdfGenerator.js";
import { createMailTransport } from "./transport.js";

/** Load certificate PDF template bytes and optionally stamp a student's name into page 1. */
export async function resolveCertificateAttachment(
    certificateTemplate,
    eventName,
    studentName = ""
) {
    const templateBytes = await loadCertificateTemplateBytes(certificateTemplate);
    return generatePersonalizedCertificatePdf({
        templateBytes,
        studentName,
        eventName,
    });
}

/** Email an event certificate PDF attachment to a student recipient via SMTP. */
export async function sendCertificateEmail({
    to,
    studentName,
    studentId,
    eventName,
    eventDate,
    location,
    attachment,
}) {
    const mailConfig = createMailTransport();
    if (!mailConfig) {
        const error = new Error("Email service is not configured on the server.");
        error.code = "SMTP_NOT_CONFIGURED";
        throw error;
    }

    await mailConfig.transporter.sendMail({
        from: mailConfig.from,
        to,
        subject: `Your Event Certificate - ${eventName}`,
        text: `Hello ${studentName || "Participant"},

Thank you for attending ${eventName}. Please find your certificate attached as a PDF.

Participant: ${studentName || "Participant"}
Student ID: ${studentId || "—"}
Event: ${eventName}
Date: ${eventDate || "—"}
Location: ${location || "—"}

Best regards,
Westmead International School
`,
        attachments: [attachment],
    });
}
