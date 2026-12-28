import db from "../../config/db.js";

/** Insert a new student record and return its inserted ID. */
export const createStudent = async ({
    student_id,
    lastname,
    firstname,
    middlename,
    suffix,
    email,
    department,
    major_program,
    year_level,
    status,
}) => {
    const [result] = await db.query(
        `INSERT INTO students
        (
            student_id,
            lastname,
            firstname,
            middlename,
            suffix,
            email,
            department,
            major_program,
            year_level,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            student_id,
            lastname,
            firstname,
            middlename || null,
            suffix || null,
            email || null,
            department,
            major_program,
            year_level,
            status || "pending",
        ]
    );

    return result.insertId;
};

/** Update an existing student's profile details by ID. */
export const updateStudentById = async (
    id,
    {
        student_id,
        lastname,
        firstname,
        middlename,
        suffix,
        email,
        department,
        major_program,
        year_level,
        status,
    }
) => {
    const [result] = await db.query(
        `UPDATE students
        SET
            student_id = ?,
            lastname = ?,
            firstname = ?,
            middlename = ?,
            suffix = ?,
            email = ?,
            department = ?,
            major_program = ?,
            year_level = ?,
            status = COALESCE(?, status),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [
            student_id,
            lastname,
            firstname,
            middlename || null,
            suffix || null,
            email || null,
            department,
            major_program,
            year_level,
            status || null,
            id,
        ]
    );

    return result.affectedRows > 0;
};

/** Update a student's approval status by ID. */
export const updateStudentStatusById = async (id, status) => {
    const [result] = await db.query(
        `UPDATE students
        SET status = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [status, id]
    );

    return result.affectedRows > 0;
};

/** Delete a student and dependent certificate/attendance rows inside a transaction. */
export const deleteStudentById = async (id) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await connection.query("DELETE FROM certificates WHERE student_id = ?", [id]);
        await connection.query("DELETE FROM kiosk_attendance WHERE student_id = ?", [id]);
        const [result] = await connection.query("DELETE FROM students WHERE id = ?", [id]);
        await connection.commit();
        return result.affectedRows > 0;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};
