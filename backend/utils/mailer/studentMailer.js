import { createMailTransport } from "./transport.js";

/** Send confirmation email to a student after registration with an email address. */
export async function sendStudentRegistrationEmail({
    to,
    fullName,
    studentId,
    department,
    majorProgram,
    yearLevel,
}) {
    const mailConfig = createMailTransport();
    if (!mailConfig || !to) {
        return { skipped: true };
    }

    await mailConfig.transporter.sendMail({
        from: mailConfig.from,
        to,
        subject: "Registration Confirmed - WIS Event Attendance System",
        text: `Hello ${fullName || "Student"},

Your student registration in the WIS Event Attendance System has been recorded.

Student Number: ${studentId}
Department: ${department || "—"}
Program / Major: ${majorProgram || "—"}
Year Level: ${yearLevel || "—"}

Your registered fingerprint can now be used for event attendance and digital certificate delivery.
`,
    });

    return { skipped: false };
}
