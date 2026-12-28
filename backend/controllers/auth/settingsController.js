import db from "../../config/db.js";
import { getCurrentUserFromCookie } from "../../utils/actorContext.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";

/** Retrieve security and notification settings for the logged-in administrator. */
export const getUserSettings = async (req, res) => {
    try {
        const cookieUser = getCurrentUserFromCookie(req);
        const requestedUserId = Number(
            req.query?.userId || cookieUser?.id || req.headers["x-user-id"]
        );

        if (!Number.isInteger(requestedUserId) || requestedUserId <= 0) {
            return res.status(401).json({ message: "A valid logged-in user is required." });
        }

        const [rows] = await db.query(
            `SELECT id, fullname, email, role, organization, status, auto_logout, login_alerts
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [requestedUserId]
        );

        const user = rows[0];
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        return res.status(200).json({
            settings: {
                autoLogout: Boolean(user.auto_logout),
                loginAlerts: Boolean(user.login_alerts),
            },
            user: {
                ...user,
                auto_logout: Boolean(user.auto_logout),
                login_alerts: Boolean(user.login_alerts),
            },
        });
    } catch (error) {
        console.error("Get user settings error:", error);
        return res.status(500).json({ message: "Failed to load user settings." });
    }
};

/** Persist updated auto-logout and login-alert preferences for an administrator. */
export const updateUserSettings = async (req, res) => {
    try {
        const cookieUser = getCurrentUserFromCookie(req);
        const requestedUserId = Number(
            req.body?.userId || cookieUser?.id || req.headers["x-user-id"]
        );

        if (!Number.isInteger(requestedUserId) || requestedUserId <= 0) {
            return res.status(401).json({ message: "A valid logged-in user is required." });
        }

        const autoLogout = req.body?.autoLogout !== undefined ? Boolean(req.body.autoLogout) : true;
        const loginAlerts =
            req.body?.loginAlerts !== undefined ? Boolean(req.body.loginAlerts) : true;

        const [result] = await db.query(
            `UPDATE users
             SET auto_logout = ?,
                 login_alerts = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [autoLogout ? 1 : 0, loginAlerts ? 1 : 0, requestedUserId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        publishLiveUpdate("settings", {
            action: "updated",
            userId: requestedUserId,
        });

        return res.status(200).json({
            message: "Settings saved successfully.",
            settings: {
                autoLogout,
                loginAlerts,
            },
        });
    } catch (error) {
        console.error("Update user settings error:", error);
        return res.status(500).json({ message: "Failed to save user settings." });
    }
};
