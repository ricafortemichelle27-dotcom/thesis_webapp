const ALL_DEPARTMENT_TOKENS = new Set(['all', 'all department', 'all departments']);
const ALL_PROGRAM_TOKENS = new Set([
    'all',
    'all major',
    'all majors',
    'all program',
    'all programs',
    'all major/program',
    'all major/programs',
    'all majors/programs',
]);
const ALL_YEAR_TOKENS = new Set(['all', 'all year', 'all years', 'all year level', 'all year levels']);

const PROGRAM_ALIASES = new Map([
    ['bs business administration-marketing management', 'bs business administration-marketing'],
    ['bachelor of secondary education-mathematics', 'bsed mathematics'],
    ['bachelor of secondary education-english', 'bsed english'],
    ['bachelor of secondary education-science', 'bsed science'],
]);

/** Normalize whitespace, dashes, slashes, and casing for academic metadata comparison. */
export function normalizeEligibilityText(value) {
    return String(value ?? '')
        .normalize('NFKC')
        .replace(/[\u2010-\u2015\u2212]/g, '-')
        .replace(/\s*-\s*/g, '-')
        .replace(/\s*\/\s*/g, '/')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

/** Map equivalent degree/program names to a single canonical comparison key. */
export function canonicalizeAcademicProgram(value) {
    const normalized = normalizeEligibilityText(value);
    return PROGRAM_ALIASES.get(normalized) ?? normalized;
}

/** Return true if a student's department, program, and year level match any eligibility rule. */
export function doesStudentMatchEligibility(student, rules = []) {
    if (!student || typeof student !== 'object') return false;
    if (!Array.isArray(rules) || rules.length === 0) return true;

    const studentDept = normalizeEligibilityText(student.department);
    const studentProgram = canonicalizeAcademicProgram(student.major_program);
    const studentYear = normalizeEligibilityText(student.year_level);

    return rules.some((rule) => {
        if (!rule || typeof rule !== 'object') return false;
        const ruleDept = normalizeEligibilityText(rule.department);
        const ruleProgram = normalizeEligibilityText(rule.major_program);
        const ruleYear = normalizeEligibilityText(rule.year_level);

        const deptMatch = !ruleDept || ALL_DEPARTMENT_TOKENS.has(ruleDept) || ruleDept === studentDept;
        const programMatch =
            !ruleProgram ||
            ALL_PROGRAM_TOKENS.has(ruleProgram) ||
            canonicalizeAcademicProgram(rule.major_program) === studentProgram;
        const yearMatch = !ruleYear || ALL_YEAR_TOKENS.has(ruleYear) || ruleYear === studentYear;

        return deptMatch && programMatch && yearMatch;
    });
}
