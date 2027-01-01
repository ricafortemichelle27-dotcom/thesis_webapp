import {
    createStudent,
    deleteStudentById,
    getAllStudents,
    getStudentById,
    getStudentByStudentId,
    updateStudentById,
} from "../../models/studentModel.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { autoDeliverPendingCertificatesForStudent } from "../../services/certificates/certificateDeliveryService.js";
import { sendStudentRegistrationEmail } from "../../utils/mailer/studentMailer.js";
import {
    VALID_STUDENT_STATUSES,
    normalizeOptionalText,
    parseStudentId,
} from "./studentValidation.js";

function notifyStudentRegistered(student) {
    if (!student?.email) {
        return;
    }

    const fullName = [student.firstname, student.middlename, student.lastname, student.suffix]
        .filter(Boolean)
        .join(" ");

    void sendStudentRegistrationEmail({
        to: student.email,
        fullName,
        studentId: student.student_id,
        department: student.department,
        majorProgram: student.major_program,
        yearLevel: student.year_level,
    }).catch((emailError) => {
        console.error("Student registration email error:", emailError?.message || emailError);
    });
}

/** Register a new student record. */
export const createStudentAccount = async (req, res) => {
    try {
        const {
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
        } = req.body;

        if (
            !student_id ||
            !lastname ||
            !firstname ||
            !department ||
            !major_program ||
            !year_level
        ) {
            return res.status(400).json({
                message:
                    "Student ID, last name, first name, department, major/program, and year level are required.",
            });
        }

        const normalizedStatus =
            typeof status === "string" ? status.trim().toLowerCase() : "pending";

        if (!VALID_STUDENT_STATUSES.has(normalizedStatus)) {
            return res.status(400).json({ message: "Invalid student status." });
        }

        const id = await createStudent({
            student_id: student_id.trim(),
            lastname: lastname.trim(),
            firstname: firstname.trim(),
            middlename: normalizeOptionalText(middlename),
            suffix: normalizeOptionalText(suffix),
            email: normalizeOptionalText(email).toLowerCase() || null,
            department: department.trim(),
            major_program: major_program.trim(),
            year_level: year_level.trim(),
            status: normalizedStatus,
        });

        const student = await getStudentById(id);
        publishLiveUpdate("students", { action: "created", entityId: id });
        notifyStudentRegistered(student);

        return res.status(201).json({
            message: "Student registered successfully.",
            student,
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            const { student_id, firstname, lastname, email } = req.body || {};
            const normalizedEmail = normalizeOptionalText(email).toLowerCase() || null;

            if (normalizedEmail && student_id && firstname && lastname) {
                const existing = await getStudentByStudentId(student_id.trim());
                if (
                    existing &&
                    !existing.email &&
                    existing.firstname.trim().toLowerCase() === firstname.trim().toLowerCase() &&
                    existing.lastname.trim().toLowerCase() === lastname.trim().toLowerCase()
                ) {
                    await updateStudentById(existing.id, {
                        ...existing,
                        email: normalizedEmail,
                    });
                    const updatedStudent = await getStudentById(existing.id);
                    publishLiveUpdate("students", { action: "updated", entityId: existing.id });
                    notifyStudentRegistered(updatedStudent);
                    void autoDeliverPendingCertificatesForStudent(updatedStudent.id).catch((err) => {
                        console.error("Auto certificate delivery on email update failed:", err);
                    });
                    return res.status(200).json({
                        message: "Student registration email recorded.",
                        student: updatedStudent,
                    });
                }
            }

            return res.status(409).json({
                message: "A student with that Student ID already exists.",
            });
        }

        console.error("Create student error:", error);
        return res.status(500).json({ message: "Failed to register student." });
    }
};

/** Retrieve all student records. */
export const getStudents = async (req, res) => {
    try {
        const students = await getAllStudents();
        return res.status(200).json({ students });
    } catch (error) {
        console.error("Get students error:", error);
        return res.status(500).json({ message: "Failed to retrieve students." });
    }
};

/** Retrieve a single student record by ID. */
export const getStudent = async (req, res) => {
    try {
        const student = await getStudentById(req.params.id);
        if (!student) {
            return res.status(404).json({ message: "Student not found." });
        }

        return res.status(200).json({ student });
    } catch (error) {
        console.error("Get student error:", error);
        return res.status(500).json({ message: "Failed to retrieve student." });
    }
};

/** Update profile fields on an existing student record. */
export const updateStudent = async (req, res) => {
    try {
        const numericId = parseStudentId(req.params.id);
        if (!numericId) {
            return res.status(400).json({ message: "A valid student ID is required." });
        }

        const existingStudent = await getStudentById(numericId);
        if (!existingStudent) {
            return res.status(404).json({ message: "Student not found." });
        }

        const {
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
        } = req.body;

        const normalizedStatus =
            typeof status === "string"
                ? status.trim().toLowerCase()
                : existingStudent.status;

        if (!VALID_STUDENT_STATUSES.has(normalizedStatus)) {
            return res.status(400).json({ message: "Invalid student status." });
        }

        await updateStudentById(numericId, {
            student_id: normalizeOptionalText(student_id) || existingStudent.student_id,
            lastname: normalizeOptionalText(lastname) || existingStudent.lastname,
            firstname: normalizeOptionalText(firstname) || existingStudent.firstname,
            middlename:
                middlename !== undefined
                    ? normalizeOptionalText(middlename)
                    : existingStudent.middlename,
            suffix:
                suffix !== undefined
                    ? normalizeOptionalText(suffix)
                    : existingStudent.suffix,
            email:
                email !== undefined
                    ? normalizeOptionalText(email).toLowerCase()
                    : existingStudent.email,
            department: normalizeOptionalText(department) || existingStudent.department,
            major_program:
                normalizeOptionalText(major_program) || existingStudent.major_program,
            year_level: normalizeOptionalText(year_level) || existingStudent.year_level,
            status: normalizedStatus,
        });

        const student = await getStudentById(numericId);
        publishLiveUpdate("students", { action: "updated", entityId: numericId });

        const previousEmail = (existingStudent.email || "").trim().toLowerCase();
        const nextEmail = (student?.email || "").trim().toLowerCase();
        if (nextEmail && nextEmail !== previousEmail) {
            void autoDeliverPendingCertificatesForStudent(student.id).catch((err) => {
                console.error("Auto certificate delivery on email update failed:", err);
            });
        }

        return res.status(200).json({
            message: "Student updated successfully.",
            student,
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "A student with that Student ID already exists.",
            });
        }

        console.error("Update student error:", error);
        return res.status(500).json({ message: "Failed to update student." });
    }
};

/** Delete a student record and publish a live update. */
export const deleteStudent = async (req, res) => {
    try {
        const numericId = parseStudentId(req.params.id);
        if (!numericId) {
            return res.status(400).json({ message: "A valid student ID is required." });
        }

        const deleted = await deleteStudentById(numericId);
        if (!deleted) {
            return res.status(404).json({ message: "Student not found." });
        }

        publishLiveUpdate("students", { action: "deleted", entityId: numericId });

        return res.status(200).json({
            message: "Student deleted successfully.",
            studentId: numericId,
        });
    } catch (error) {
        console.error("Delete student error:", error);
        return res.status(500).json({ message: "Failed to delete student." });
    }
};
