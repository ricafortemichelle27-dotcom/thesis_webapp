export const VALID_STUDENT_STATUSES = new Set([
    "pending",
    "approved",
    "rejected",
    "active",
    "inactive",
]);

/** Trim string input or return empty string when non-string/nullish. */
export const normalizeOptionalText = (value) =>
    typeof value === "string" ? value.trim() : "";

/** Parse and validate a positive numeric student ID parameter. */
export function parseStudentId(rawId) {
    const numericId = Number(rawId);
    return Number.isInteger(numericId) && numericId > 0 ? numericId : null;
}
