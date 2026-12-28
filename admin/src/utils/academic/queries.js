import { academicStructure } from "./structureData.js";

/** Find a department entry in the academic structure table. */
export const getDepartment = (department) =>
    academicStructure.find((item) => item.department === department);

/** Find a specific program within a department. */
export const getProgram = (department, program) =>
    getDepartment(department)?.programs.find((item) => item.name === program);

/** Return the list of programs belonging to a department. */
export const getPrograms = (department) => getDepartment(department)?.programs || [];

/** Return available majors for a department/program pair. */
export const getMajors = (department, program) =>
    getProgram(department, program)?.majors || [];
