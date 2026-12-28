import bcrypt from "bcryptjs";
import db from "../../config/db.js";
import { findUserByEmail } from "../../models/userModel.js";
import { getCurrentUserFromCookie } from "../../utils/actorContext.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { sendPasswordResetEmail } from "../../utils/mailer/authMailer.js";
import { generateTemporaryPassword, hashPassword } from "../../utils/passwordUtils.js";

/** Update an authenticated admin user's password after verifying strength and current credentials. */
export const changePassword = async (req, res) => {
    try {
        const cookieUser = getCurrentUserFromCookie(req);
        const requestedUserId = Number(
            cookieUser?.id || req.body?.userId || req.headers["x-user-id"]
        );

        if (!Number.isInteger(requestedUserId) || requestedUserId <= 0) {
            return res.status(401).json({
                message: "You must be logged in to change your password.",
            });
        }

        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Current password and new password are required.",
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: "New password must contain at least 8 characters.",
            });
        }

        if (
            !/[A-Z]/.test(newPassword) ||
            !/[0-9]/.test(newPassword) ||
            !/[^A-Za-z0-9]/.test(newPassword)
        ) {
            return res.status(400).json({
                message:
                    "New password must include an uppercase letter, a number, and a special character.",
            });
        }

        const [rows] = await db.query(
            `SELECT id, fullname, email, password, status, role, organization
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [requestedUserId]
        );

        const user = rows[0];
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        if (user.status !== "active") {
            return res.status(403).json({ message: "This account is inactive." });
        }

        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
            return res.status(401).json({ message: "Current password is incorrect." });
        }

        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
            return res.status(400).json({
                message: "New password must be different from the current password.",
            });
        }

        const newPasswordHash = await bcrypt.hash(newPassword, 10);
        await db.query(
            `UPDATE users
             SET password = ?,
                 must_change_password = 0,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND role IN ('system_admin', 'event_admin')`,
            [newPasswordHash, requestedUserId]
        );

        const updatedUser = {
            id: user.id,
            fullname: user.fullname,
            email: user.email,
            role: user.role,
            organization: user.organization,
            must_change_password: 0,
        };

        publishLiveUpdate("settings", {
            action: "password-changed",
            userId: requestedUserId,
        });

        return res.status(200).json({
            message: "Password changed successfully.",
            user: updatedUser,
        });
    } catch (error) {
        console.error("Change password error:", error);
        return res.status(500).json({ message: "Failed to change password." });
    }
};

/** Generate and email a temporary password for an active administrator account. */
export const forgotPassword = async (req, res) => {
    try {
        const normalizedEmail =
            typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";

        if (!normalizedEmail) {
            return res.status(400).json({ message: "Email address is required." });
        }

        const user = await findUserByEmail(normalizedEmail);
        if (!user) {
            return res.status(404).json({
                message: "No administrator account was found with that email address.",
            });
        }

        if (user.status !== "active") {
            return res.status(403).json({ message: "This account is inactive." });
        }

        const temporaryPassword = generateTemporaryPassword();
        const passwordHash = await hashPassword(temporaryPassword);

        try {
            await sendPasswordResetEmail(user.email, user.fullname, temporaryPassword);
        } catch (emailError) {
            if (emailError.code === "SMTP_NOT_CONFIGURED") {
                return res.status(500).json({ message: emailError.message });
            }
            throw emailError;
        }

        await db.query(
            `UPDATE users
             SET password = ?,
                 must_change_password = 1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [passwordHash, user.id]
        );

        return res.status(200).json({
            message: "A temporary password has been sent to your email address.",
        });
    } catch (error) {
        console.error("Forgot password error:", error);
        return res.status(500).json({
            message: "Unable to send password reset email right now. Please try again later.",
        });
    }
};
