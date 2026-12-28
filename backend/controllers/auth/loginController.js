import bcrypt from "bcryptjs";
import { findUserByEmail } from "../../models/userModel.js";
import { sendLoginAlertEmail } from "../../utils/mailer/authMailer.js";

/** Authenticate an administrator account and issue an HttpOnly session cookie. */
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim() : email;

        if (!normalizedEmail || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const user = await findUserByEmail(normalizedEmail);
        if (!user) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        if (user.status !== "active") {
            return res.status(403).json({ message: "This account is inactive." });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        // Do not send the password back to React
        const userData = {
            id: user.id,
            fullname: user.fullname,
            email: user.email,
            role: user.role,
            organization: user.organization,
            must_change_password: user.must_change_password,
            auto_logout: Boolean(user.auto_logout ?? 1),
            login_alerts: Boolean(user.login_alerts ?? 1),
        };

        const cookieParts = [
            `user=${encodeURIComponent(JSON.stringify(userData))}`,
            "Path=/",
            "Max-Age=86400",
            "HttpOnly",
            process.env.NODE_ENV === "production" ? "SameSite=None; Secure" : "SameSite=Lax",
        ];

        res.setHeader("Set-Cookie", cookieParts.join("; "));

        if (userData.login_alerts && userData.email) {
            const forwarded = req.headers["x-forwarded-for"];
            const ipAddress = Array.isArray(forwarded)
                ? forwarded[0]
                : typeof forwarded === "string" && forwarded.trim()
                  ? forwarded.split(",")[0].trim()
                  : req.ip || req.socket?.remoteAddress || "Unknown";

            void sendLoginAlertEmail(userData, {
                ipAddress,
                userAgent: req.headers["user-agent"] || "Unknown",
                loginAt: new Date(),
            }).catch((emailError) => {
                console.error("Login alert email error:", emailError?.message || emailError);
            });
        }

        return res.status(200).json({
            message: "Login successful.",
            user: userData,
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ message: "Server error during login." });
    }
};
