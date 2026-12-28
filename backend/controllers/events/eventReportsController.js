import db from "../../config/db.js";
import { doesStudentMatchEligibility } from "../../models/eventModel.js";
import { groupRowsByKey } from "../../models/events/eventFormatters.js";
import { getActorContext } from "../../utils/actorContext.js";
import {
    formatClockTime12,
    formatDisplayReportDate,
} from "./eventDateFormatters.js";

function buildDepartmentBreakdown(rules, eligibleStudents, eventAttendance) {
    const presentStudentPks = new Set(eventAttendance.map((row) => row.student_pk));
    const matchingStudents = eligibleStudents.filter((student) =>
        doesStudentMatchEligibility(student, rules)
    );

    // Include any checked-in students not currently matched so totals stay accurate
    const breakdownMap = new Map();
    const ensureGroup = (department, program, yearLevel) => {
        const key = `${department}||${program}||${yearLevel}`;
        if (!breakdownMap.has(key)) {
            breakdownMap.set(key, {
                department: department || "Unassigned",
                program: program || "General",
                major: "",
                yearLevel: yearLevel || "All Year Levels",
                attendees: 0,
                present: 0,
                absent: 0,
            });
        }
        return breakdownMap.get(key);
    };

    const trackedStudentPks = new Set();
    for (const student of matchingStudents) {
        trackedStudentPks.add(student.id);
        const group = ensureGroup(student.department, student.major_program, student.year_level);
        group.attendees += 1;
        if (presentStudentPks.has(student.id)) {
            group.present += 1;
        }
    }

    for (const row of eventAttendance) {
        if (trackedStudentPks.has(row.student_pk)) {
            continue;
        }
        const group = ensureGroup(row.department, row.major_program, row.year_level);
        group.attendees += 1;
        group.present += 1;
    }

    return Array.from(breakdownMap.values())
        .map((group) => ({
            ...group,
            absent: Math.max(0, group.attendees - group.present),
        }))
        .sort((a, b) =>
            `${a.department}-${a.program}-${a.yearLevel}`.localeCompare(
                `${b.department}-${b.program}-${b.yearLevel}`
            )
        );
}

/** Generate per-event attendance breakdown reports scoped by administrator role. */
export const getAttendanceReports = async (req, res) => {
    try {
        const actorContext = await getActorContext(req);
        const filterByAdmin =
            actorContext.role === "event_admin" && actorContext.userId
                ? Number(actorContext.userId)
                : null;

        const [[events], [eligibilityRows], [eligibleStudents], [attendanceRows]] =
            await Promise.all([
                db.query(
                    `SELECT
                        e.id,
                        e.event_name,
                        e.event_admin_id,
                        u.fullname AS event_admin_name,
                        DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
                        e.time_start,
                        e.time_end,
                        e.status
                     FROM events e
                     INNER JOIN users u ON e.event_admin_id = u.id
                     WHERE (
                        e.status = 'approved'
                        OR EXISTS (SELECT 1 FROM kiosk_attendance ka WHERE ka.event_id = e.id)
                     )
                     ${filterByAdmin ? "AND e.event_admin_id = ?" : ""}
                     ORDER BY e.event_date DESC, e.time_start DESC`,
                    filterByAdmin ? [filterByAdmin] : []
                ),
                db.query(
                    `SELECT event_id, department, major_program, year_level FROM event_eligibility`
                ),
                db.query(
                    `SELECT id, student_id, department, major_program, year_level
                     FROM students
                     WHERE status IN ('active', 'approved')`
                ),
                db.query(
                    `SELECT
                        ka.event_id,
                        ka.student_id AS student_pk,
                        s.department,
                        s.major_program,
                        s.year_level
                     FROM kiosk_attendance ka
                     INNER JOIN students s ON ka.student_id = s.id`
                ),
            ]);

        const rulesByEvent = groupRowsByKey(eligibilityRows, "event_id");
        const attendanceByEvent = groupRowsByKey(attendanceRows, "event_id");

        const reports = events.map((event) => {
            const rules = rulesByEvent.get(event.id) || [];
            const eventAttendance = attendanceByEvent.get(event.id) || [];
            const departmentBreakdown = buildDepartmentBreakdown(
                rules,
                eligibleStudents,
                eventAttendance
            );

            const totalAttendees = departmentBreakdown.reduce((sum, row) => sum + row.attendees, 0);
            const presentCount = eventAttendance.length;
            const absentCount = Math.max(0, totalAttendees - presentCount);
            const formattedStart = formatClockTime12(event.time_start);
            const formattedEnd = formatClockTime12(event.time_end);
            const safeBaseName = String(event.event_name || "Event")
                .trim()
                .replace(/[^A-Za-z0-9]+/g, "_");

            return {
                id: event.id,
                eventName: event.event_name,
                eventAdmin: event.event_admin_name || "Unknown Admin",
                eventAdminId: event.event_admin_id,
                eventDate: event.event_date,
                date: formatDisplayReportDate(event.event_date),
                time:
                    formattedStart && formattedEnd
                        ? `${formattedStart} - ${formattedEnd}`
                        : formattedStart || "—",
                attendees: totalAttendees,
                present: presentCount,
                absent: absentCount,
                fileName: `${safeBaseName}_Attendance_Report.csv`,
                departmentBreakdown,
            };
        });

        return res.status(200).json({ reports });
    } catch (error) {
        console.error("Attendance reports error:", error);
        return res.status(500).json({ message: "Failed to retrieve attendance reports." });
    }
};
