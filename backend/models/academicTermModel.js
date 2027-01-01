import db from "../config/db.js";

let tableReadyPromise = null;

/** Idempotently create the `academic_terms` table on first use (TiDB v8 InnoDB). */
export async function ensureAcademicTermsTable() {
    if (!tableReadyPromise) {
        tableReadyPromise = db
            .query(
                `CREATE TABLE IF NOT EXISTS academic_terms (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    school_year VARCHAR(20) NOT NULL,
                    semester ENUM('1st Semester', '2nd Semester', 'Summer') NOT NULL,
                    start_date DATE NOT NULL,
                    end_date DATE NOT NULL,
                    events_cleaned_at TIMESTAMP NULL DEFAULT NULL,
                    fourth_year_cleaned_at TIMESTAMP NULL DEFAULT NULL,
                    updated_by INT NULL DEFAULT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
            )
            .catch((error) => {
                tableReadyPromise = null;
                throw error;
            });
    }
    await tableReadyPromise;
}

/** Retrieve the active academic term configuration (singleton row id = 1), or null if unset. */
export async function getActiveAcademicTerm() {
    await ensureAcademicTermsTable();
    const [rows] = await db.query(
        `SELECT
            id,
            school_year,
            semester,
            DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date,
            DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date,
            events_cleaned_at,
            fourth_year_cleaned_at,
            updated_by,
            updated_at
         FROM academic_terms
         WHERE id = 1
         LIMIT 1`
    );
    return rows[0] || null;
}

/** Save or update the active academic term (id = 1), selectively resetting cleanup flags. */
export async function upsertActiveAcademicTerm({
    schoolYear,
    semester,
    startDate,
    endDate,
    updatedBy = null,
    resetEventsCleaned = false,
    resetFourthYearCleaned = false,
}) {
    await ensureAcademicTermsTable();
    const eventsCleanedClause = resetEventsCleaned
        ? "events_cleaned_at = NULL,"
        : "";
    const fourthYearCleanedClause = resetFourthYearCleaned
        ? "fourth_year_cleaned_at = NULL,"
        : "";

    await db.query(
        `INSERT INTO academic_terms (
            id,
            school_year,
            semester,
            start_date,
            end_date,
            updated_by
        )
        VALUES (1, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            school_year = VALUES(school_year),
            semester = VALUES(semester),
            start_date = VALUES(start_date),
            end_date = VALUES(end_date),
            ${eventsCleanedClause}
            ${fourthYearCleanedClause}
            updated_by = VALUES(updated_by),
            updated_at = CURRENT_TIMESTAMP`,
        [schoolYear, semester, startDate, endDate, updatedBy]
    );
    return getActiveAcademicTerm();
}
