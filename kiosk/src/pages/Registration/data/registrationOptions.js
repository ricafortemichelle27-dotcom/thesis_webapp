/**
 * Department-to-program mapping and year level options for kiosk student registration,
 * aligned with admin academic structure rules.
 */

export const ACADEMIC_DEPARTMENTS = [
    {
        department: "SEBA",
        programs: [
            { name: "AB Economics" },
            { name: "BS Entrepreneurship" },
            { name: "BS Real Estate Management" },
            { name: "BS Accountancy" },
            { name: "BS Business Administration-Business Economics" },
            { name: "BS Business Administration-Human Resource Management" },
            { name: "BS Business Administration-Marketing" },
            { name: "BS Customs Administration" },
        ],
    },
    {
        department: "COE",
        programs: [
            { name: "General Engineering", firstYearOnly: true },
            { name: "BS Civil Engineering" },
            { name: "BS Computer Engineering" },
            { name: "BS Electrical Engineering" },
            { name: "BS Electronics Engineering" },
            { name: "BS Industrial Engineering" },
            { name: "BS Mechanical Engineering" },
        ],
    },
    {
        department: "CTHM",
        programs: [
            { name: "BS Tourism Management" },
            { name: "BS Hospitality Management" },
        ],
    },
    {
        department: "CAS",
        programs: [
            { name: "BA Communication" },
            { name: "BS Psychology" },
            { name: "BA English Language Studies" },
            { name: "BS Public Administration" },
            { name: "BA Political Science" },
            { name: "BS Mathematics" },
            { name: "BS Sociology" },
        ],
    },
    {
        department: "SOC",
        programs: [{ name: "BS Criminology" }],
    },
    {
        department: "CTE",
        programs: [
            { name: "BSEd Mathematics" },
            { name: "BSEd English" },
            { name: "BSEd Science" },
            { name: "Bachelor of Early Childhood Education" },
        ],
    },
    {
        department: "CITCS",
        programs: [
            { name: "BS Information Technology" },
            { name: "BS Computer Science" },
        ],
    },
];

export const DEPARTMENT_OPTIONS = ACADEMIC_DEPARTMENTS.map(
    ({ department }) => department
);

export const YEAR_LEVEL_OPTIONS = [
    "1st Year",
    "2nd Year",
    "3rd Year",
    "4th Year",
    "5th Year",
];

/** Return selectable program names belonging to the chosen department. */
export function getProgramsForDepartment(department) {
    const entry = ACADEMIC_DEPARTMENTS.find(
        (item) => item.department === department
    );
    return entry ? entry.programs.map((program) => program.name) : [];
}

/** Return true if the selected department program restricts enrollment to 1st Year only. */
export function isFirstYearOnlyProgram(department, programName) {
    const entry = ACADEMIC_DEPARTMENTS.find(
        (item) => item.department === department
    );
    const match = entry?.programs.find((program) => program.name === programName);
    return Boolean(match?.firstYearOnly);
}
