import nodemailer from "nodemailer";

/** Read SMTP configuration from environment variables and return a configured transporter, or null. */
export function createMailTransport() {
    const smtpUser = String(process.env.SMTP_USER || "").trim();
    const smtpPassword = String(process.env.SMTP_PASSWORD || "").replace(/\s+/g, "");
    const smtpFrom = String(process.env.SMTP_FROM || smtpUser || "").trim();

    if (!smtpUser || !smtpPassword) {
        return null;
    }

    return {
        from: smtpFrom,
        transporter: nodemailer.createTransport({
            host: process.env.SMTP_HOST || "smtp.gmail.com",
            port: Number(process.env.SMTP_PORT || 587),
            secure: process.env.SMTP_SECURE === "true",
            tls: {
                rejectUnauthorized: false,
            },
            auth: {
                user: smtpUser,
                pass: smtpPassword,
            },
        }),
    };
}
