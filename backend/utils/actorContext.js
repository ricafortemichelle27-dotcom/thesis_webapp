import db from "../config/db.js";

/** Extract the parsed JSON payload from the `user` HTTP cookie if present and valid. */
export function getCurrentUserFromCookie(req) {
    const cookies = req.headers.cookie || "";
    const userCookie = cookies
        .split(";")
        .map((cookie) => cookie.trim())
        .find((cookie) => cookie.startsWith("user="));

    if (!userCookie) {
        return null;
    }

    try {
        const encodedValue = userCookie.slice("user=".length);
        const parsedValue = decodeURIComponent(encodedValue);
        return JSON.parse(parsedValue);
    } catch {
        return null;
    }
}

/** Read requesting user ID from query, body, or headers (matching existing API contract). */
export function getRequestingUserId(req) {
    return (
        req.query?.requested_by_user_id ||
        req.body?.requested_by_user_id ||
        req.headers["x-user-id"] ||
        null
    );
}

/** Fetch a user's role string by numeric/string ID. */
export async function getUserRoleById(userId) {
    if (!userId) {
        return null;
    }

    const [rows] = await db.query("SELECT role FROM users WHERE id = ?", [userId]);
    return rows[0]?.role || null;
}

/** Resolve the acting user's ID and database role from a request. */
export async function getActorContext(req) {
    const requestedByUserId = getRequestingUserId(req);
    const parsedUserId = requestedByUserId ? Number(requestedByUserId) : null;
    const role = parsedUserId ? await getUserRoleById(parsedUserId) : null;

    return {
        userId: parsedUserId,
        role,
    };
}

/** Build the standard 403 unauthorized JSON error response. */
export function createUnauthorizedResponse(
    res,
    message = "You are not authorized to access this resource."
) {
    return res.status(403).json({ message });
}
