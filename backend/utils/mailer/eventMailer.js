import { createMailTransport } from "./transport.js";

/** Notify the assigned Event Admin via email when System Admin approves or declines an event. */
export async function sendEventDecisionEmail({
    to,
    adminName,
    eventName,
    eventDate,
    location,
    decision,
    declineReason = null,
}) {
    const mailConfig = createMailTransport();
    if (!mailConfig || !to) {
        return { skipped: true };
    }

    const normalizedDecision = decision === "approved" ? "approved" : "declined";
    const statusLabel = normalizedDecision === "approved" ? "Approved" : "Declined";
    const reasonBlock =
        normalizedDecision === "declined" && declineReason
            ? `\nDecline Reason: ${declineReason}\n`
            : "";

    await mailConfig.transporter.sendMail({
        from: mailConfig.from,
        to,
        subject: `Event ${statusLabel}: ${eventName} - WIS Event Attendance System`,
        text: `Hello ${adminName || "Event Admin"},

Your proposed event has been ${normalizedDecision} by the System Administrator.

Event: ${eventName}
Date: ${eventDate || "TBA"}
Location: ${location || "TBA"}
Status: ${statusLabel}
${reasonBlock}
Please log in to the Admin Portal to view the updated event details.
`,
    });

    return { skipped: false };
}
