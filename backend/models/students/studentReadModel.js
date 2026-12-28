import db from "../../config/db.js";

const STUDENT_SELECT_FIELDS = `
    id,
    student_id,
    lastname,
    firstname,
    middlename,
    suffix,
    email,
    department,
    major_program,
    year_level,
    biometric_data,
    status,
    created_at,
    updated_at
`;

/** Retrieve all student records ordered alphabetically by last and first name. */
export const getAllStudents = async () => {
    const [rows] = await db.query(
        `SELECT ${STUDENT_SELECT_FIELDS}
        FROM students
        ORDER BY lastname ASC, firstname ASC`
    );

    return rows;
};

/** Retrieve a single student record by primary key ID. */
export const getStudentById = async (id) => {
    const [rows] = await db.query(
        `SELECT ${STUDENT_SELECT_FIELDS}
        FROM students
        WHERE id = ?`,
        [id]
    );

    return rows[0];
};

/** Retrieve a single student record by school student_id string. */
export const getStudentByStudentId = async (studentId) => {
    const [rows] = await db.query(
        `SELECT ${STUDENT_SELECT_FIELDS}
        FROM students
        WHERE student_id = ?
        LIMIT 1`,
        [studentId]
    );

    return rows[0];
};
