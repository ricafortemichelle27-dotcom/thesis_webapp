import {
    getActiveAcademicTerm,
    upsertActiveAcademicTerm,
} from "../models/academicTermModel.js";
import {
    getTodayInAppTimezone,
    runAcademicTermCleanup,
} from "../services/academicTerm/academicTermService.js";
import {
    createUnauthorizedResponse,
    getActorContext,
} from "../utils/actorContext.js";
import { publishLiveUpdate } from "../utils/liveEvents.js";

const VALID_SEMESTERS = new Set(["1st Semester", "2nd Semester", "Summer"]);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SCHOOL_YEAR_RE = /^(\d{4})\s*-\s*(\d{4})$/;

function isValidIsoDate(value) {
    if (typeof value !== "string" || !ISO_DATE_RE.test(value)) {
        return false;
    }
    const [year, month, day] = value.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
    );
}

function formatTermResponse(term, todayDate) {
    if (!term) {
        return null;
    }

    return {
        schoolYear: term.school_year,
        semester: term.semester,
        startDate: term.start_date,
        endDate: term.end_date,
        eventsCleanedAt: term.events_cleaned_at || null,
        fourthYearCleanedAt: term.fourth_year_cleaned_at || null,
        isEnded: todayDate > term.end_date,
        updatedAt: term.updated_at || null,
    };
}

/** Retrieve the currently active School Year and Semester settings. */
export const getAcademicTerm = async (_req, res) => {
    try {
        const todayDate = getTodayInAppTimezone();
        const term = await getActiveAcademicTerm();
        return res.status(200).json({
            term: formatTermResponse(term, todayDate),
            todayDate,
        });
    } catch (error) {
        console.error("Get academic term error:", error);
        return res.status(500).json({
            message: "Failed to load academic term settings.",
        });
    }
};

/** Create or update the active School Year and Semester settings (System Admin only). */
export const saveAcademicTerm = async (req, res) => {
    try {
        const actor = await getActorContext(req);
        if (actor.role !== "system_admin") {
            return createUnauthorizedResponse(
                res,
                "Only System Admins can update School Year and Semester settings."
            );
        }

        const rawSchoolYear = String(req.body?.schoolYear || "").trim();
        const syMatch = rawSchoolYear.match(SCHOOL_YEAR_RE);
        if (!syMatch) {
            return res.status(400).json({
                message: "School Year must follow the YYYY-YYYY format (e.g., 2026-2027).",
            });
        }
        const startYear = Number(syMatch[1]);
        const endYear = Number(syMatch[2]);
        if (endYear <= startYear) {
            return res.status(400).json({
                message: "School Year ending year must be later than the starting year.",
            });
        }
        const schoolYear = `${startYear}-${endYear}`;

        const semester = String(req.body?.semester || "").trim();
        if (!VALID_SEMESTERS.has(semester)) {
            return res.status(400).json({
                message: "Semester must be 1st Semester, 2nd Semester, or Summer.",
            });
        }

        const startDate = String(req.body?.startDate || "").trim();
        const endDate = String(req.body?.endDate || "").trim();
        if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
            return res.status(400).json({
                message: "Please provide valid Start and End of Semester dates.",
            });
        }
        if (startDate >= endDate) {
            return res.status(400).json({
                message: "End of Semester must be later than Start of Semester.",
            });
        }

        const existing = await getActiveAcademicTerm();
        const resetEventsCleaned =
            !existing ||
            existing.school_year !== schoolYear ||
            existing.semester !== semester ||
            existing.start_date !== startDate ||
            existing.end_date !== endDate;
        const resetFourthYearCleaned =
            !existing ||
            existing.school_year !== schoolYear ||
            existing.semester !== semester ||
            existing.end_date !== endDate;

        await upsertActiveAcademicTerm({
            schoolYear,
            semester,
            startDate,
            endDate,
            updatedBy: actor.userId || null,
            resetEventsCleaned,
            resetFourthYearCleaned,
        });

        const todayDate = getTodayInAppTimezone();
        let cleanup = {
            skipped: false,
            termEnded: todayDate > endDate,
            deletedEvents: 0,
            deletedStudents: 0,
        };

        if (todayDate > endDate) {
            cleanup = await runAcademicTermCleanup({ todayDate });
        }

        publishLiveUpdate("academic-term", { action: "updated" });
        const saved = await getActiveAcademicTerm();

        return res.status(200).json({
            message:
                cleanup.deletedEvents > 0 || cleanup.deletedStudents > 0
                    ? `Academic term saved. Cleaned up ${cleanup.deletedEvents} event(s) and ${cleanup.deletedStudents} 4th Year student(s).`
                    : "School Year and Semester settings saved.",
            term: formatTermResponse(saved, todayDate),
            todayDate,
            cleanup,
        });
    } catch (error) {
        console.error("Save academic term error:", error);
        return res.status(500).json({
            message: "Failed to save academic term settings.",
        });
    }
};
