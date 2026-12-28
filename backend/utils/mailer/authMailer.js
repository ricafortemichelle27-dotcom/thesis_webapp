import { createMailTransport } from "./transport.js";

/** Send initial temporary login credentials to a newly created Event Admin. */
export async function sendTemporaryPasswordEmail(email, fullname, temporaryPassword) {
    const mailConfig = createMailTransport();
    if (!mailConfig) {
        throw new Error("SMTP email configuration is missing.");
    }

    await mailConfig.transporter.sendMail({
        from: mailConfig.from,
        to: email,
        subject: "Your Event Admin account",
        text: `Hello ${fullname},

Your Event Admin account has been created.

Login email / username: ${email}
Temporary password: ${temporaryPassword}

This password is temporary and must be changed immediately after logging in.
`,
    });
}

/** Send a password reset email containing a newly generated temporary password. */
export async function sendPasswordResetEmail(email, fullname, temporaryPassword) {
    const mailConfig = createMailTransport();
    if (!mailConfig) {
        const error = new Error("Email service is not configured on the server.");
        error.code = "SMTP_NOT_CONFIGURED";
        throw error;
    }

    await mailConfig.transporter.sendMail({
        from: mailConfig.from,
        to: email,
        subject: "Password Reset - WIS Event Attendance System",
        text: `Hello ${fullname},

We received a request to reset your administrator account password.

Login email: ${email}
Temporary password: ${temporaryPassword}

Please log in with this temporary password and change it in System Settings immediately.
`,
    });
}

/** Send a security notification email when an administrator logs in. */
export async function sendLoginAlertEmail(user, { ipAddress, userAgent, loginAt } = {}) {
    const mailConfig = createMailTransport();
    if (!mailConfig || !user?.email) {
        return { skipped: true };
    }

    const timestamp = (loginAt instanceof Date ? loginAt : new Date()).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "medium",
    });

    await mailConfig.transporter.sendMail({
        from: mailConfig.from,
        to: user.email,
        subject: "New Login Alert - WIS Event Attendance System",
        text: `Hello ${user.fullname || "Administrator"},

A login to your WIS Event Attendance System administrator account was recorded.

Account: ${user.email}
Role: ${user.role || "admin"}
Time: ${timestamp}
IP Address: ${ipAddress || "Unknown"}
Device / Browser: ${userAgent || "Unknown"}

If this was not you, please change your password immediately in System Settings.
`,
    });

    return { skipped: false };
}
