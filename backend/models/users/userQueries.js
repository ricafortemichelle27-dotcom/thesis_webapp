import db from "../../config/db.js";

/** Find a user account by email address for authentication flows. */
export const findUserByEmail = async (email) => {
    const [rows] = await db.query(
        `SELECT 
            id,
            fullname,
            email,
            password,
            role,
            organization,
            status,
            must_change_password,
            auto_logout,
            login_alerts
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [email]
    );

    return rows[0];
};

/** Find a user account by primary key ID. */
export const findUserById = async (id) => {
    const [rows] = await db.query(
        `SELECT
            id,
            fullname,
            email,
            role,
            organization,
            status,
            auto_logout,
            login_alerts
         FROM users
         WHERE id = ?
         LIMIT 1`,
        [id]
    );

    return rows[0];
};
