import {
    getStudentById,
    updateStudentStatusById,
} from "../../models/studentModel.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { VALID_STUDENT_STATUSES, parseStudentId } from "./studentValidation.js";

/** Update a student's approval/activation status. */
export const updateStudentStatus = async (req, res) => {
    try {
        const numericId = parseStudentId(req.params.id);
        if (!numericId) {
            return res.status(400).json({ message: "A valid student ID is required." });
        }

        const normalizedStatus =
            typeof req.body?.status === "string"
                ? req.body.status.trim().toLowerCase()
                : "";

        if (!VALID_STUDENT_STATUSES.has(normalizedStatus)) {
            return res.status(400).json({
                message: "Status must be pending, approved, rejected, active, or inactive.",
            });
        }

        const updated = await updateStudentStatusById(numericId, normalizedStatus);
        if (!updated) {
            return res.status(404).json({ message: "Student not found." });
        }

        const student = await getStudentById(numericId);
        publishLiveUpdate("students", {
            action: "status-updated",
            entityId: numericId,
        });

        return res.status(200).json({
            message: `Student status updated to ${normalizedStatus}.`,
            student,
        });
    } catch (error) {
        console.error("Update student status error:", error);
        return res.status(500).json({ message: "Failed to update student status." });
    }
};
