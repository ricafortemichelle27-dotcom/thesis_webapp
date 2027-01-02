import db from "../../config/db.js";
import { getActiveAcademicTerm } from "../../models/academicTermModel.js";
import { getActorContext } from "../../utils/actorContext.js";
import { isAlwaysOpenTestEvent } from "../../utils/testingEvent.js";
import { formatRelativeOrClockTime } from "./eventDateFormatters.js";

function getTodayCalendarDate() {
    return new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        timeZone: process.env.APP_TIMEZONE || "Asia/Manila",
    }).format(new Date());
}

/** Build dashboard statistics, recent activity feed, and actionable pending items. */
export const getDashboardSummary = async (req, res) => {
    try {
        const actorContext = await getActorContext(req);
        const filterByAdmin =
            actorContext.role === "event_admin" && actorContext.userId
                ? Number(actorContext.userId)
                : null;
        const todayDate = getTodayCalendarDate();
        const activeTerm = await getActiveAcademicTerm();
        const hasActiveTermRange = Boolean(activeTerm?.start_date && activeTerm?.end_date);

        const eventWhereClauses = ["DATE(event_date) >= ?"];
        const eventParams = [hasActiveTermRange && activeTerm.start_date > todayDate ? activeTerm.start_date : todayDate];
        if (hasActiveTermRange) {
            eventWhereClauses.push("DATE(event_date) <= ?");
            eventParams.push(activeTerm.end_date);
        }
        if (filterByAdmin) {
            eventWhereClauses.push("event_admin_id = ?");
            eventParams.push(filterByAdmin);
        }

        const buildJoinedActivityFilter = () => {
            const clauses = [];
            const params = [];
            if (hasActiveTermRange) {
                clauses.push("e.event_date >= ? AND e.event_date <= ?");
                params.push(activeTerm.start_date, activeTerm.end_date);
            }
            if (filterByAdmin) {
                clauses.push("e.event_admin_id = ?");
                params.push(filterByAdmin);
            }
            return {
                whereSql: clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "",
                params,
            };
        };

        const checkInFilter = buildJoinedActivityFilter();
        const certFilter = buildJoinedActivityFilter();
        const recentEventFilter = buildJoinedActivityFilter();

        const [
            [studentStatsRows],
            [pendingStudentRows],
            [eventRows],
            [adminStatsRows],
            [recentCheckIns],
            [recentCertificates],
            [recentEvents],
        ] = await Promise.all([
            db.query(
                `SELECT
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingRegistrations,
                    SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS studentsRegisteredToday,
                    COUNT(*) AS totalStudents
                 FROM students`
            ),
            db.query(
                `SELECT id
                 FROM students
                 WHERE status = 'pending'
                 ORDER BY created_at DESC
                 LIMIT 50`
            ),
            db.query(
                `SELECT
                    id,
                    event_name,
                    DATE_FORMAT(event_date, '%Y-%m-%d') AS event_date,
                    status,
                    is_seminar,
                    certificate_template,
                    event_description
                 FROM events
                 WHERE ${eventWhereClauses.join(" AND ")}`,
                eventParams
            ),
            db.query(
                `SELECT COUNT(*) AS activeEventAdminsCount
                 FROM users
                 WHERE role = 'event_admin' AND status = 'active'`
            ),
            db.query(
                `SELECT
                    ka.id,
                    ka.created_at AS activity_time,
                    e.id AS event_id,
                    e.event_name,
                    s.id AS student_id,
                    CONCAT(s.firstname, ' ', s.lastname) AS student_name
                 FROM kiosk_attendance ka
                 INNER JOIN students s ON ka.student_id = s.id
                 INNER JOIN events e ON ka.event_id = e.id
                 ${checkInFilter.whereSql}
                 ORDER BY ka.created_at DESC
                 LIMIT 5`,
                checkInFilter.params
            ),
            db.query(
                `SELECT
                    c.id,
                    c.created_at AS activity_time,
                    c.status,
                    e.id AS event_id,
                    e.event_name,
                    s.id AS student_id,
                    CONCAT(s.firstname, ' ', s.lastname) AS student_name
                 FROM certificates c
                 INNER JOIN students s ON c.student_id = s.id
                 INNER JOIN events e ON c.event_id = e.id
                 ${certFilter.whereSql}
                 ORDER BY c.created_at DESC
                 LIMIT 5`,
                certFilter.params
            ),
            db.query(
                `SELECT
                    e.id,
                    e.event_name,
                    e.status,
                    e.updated_at AS activity_time,
                    e.created_at,
                    u.fullname AS admin_name
                 FROM events e
                 INNER JOIN users u ON e.event_admin_id = u.id
                 ${recentEventFilter.whereSql}
                 ORDER BY e.updated_at DESC
                 LIMIT 5`,
                recentEventFilter.params
            ),
        ]);

        const studentStats = studentStatsRows[0] || {};
        const adminStats = adminStatsRows[0] || {};

        const pendingEventIds = [];
        const missingTemplateEventIds = [];
        const unconfiguredEventIds = [];

        for (const row of eventRows) {
            if (isAlwaysOpenTestEvent(row)) {
                continue;
            }
            if (row.status === "pending") {
                pendingEventIds.push(row.id);
            }
            if (
                row.status === "approved" &&
                Number(row.is_seminar) === 1 &&
                (!row.certificate_template || !String(row.certificate_template).trim())
            ) {
                missingTemplateEventIds.push(row.id);
            }
            if (
                row.status === "approved" &&
                (!row.event_description || !String(row.event_description).trim())
            ) {
                unconfiguredEventIds.push(row.id);
            }
        }

        const pendingStudentIds = pendingStudentRows.map((row) => row.id);
        const pendingRegistrations = Number(studentStats.pendingRegistrations || 0);
        const studentsRegisteredToday = Number(studentStats.studentsRegisteredToday || 0);
        const totalStudents = Number(studentStats.totalStudents || 0);
        const pendingEventsCount = pendingEventIds.length;
        const missingTemplateCount = missingTemplateEventIds.length;
        const unconfiguredEventsCount = unconfiguredEventIds.length;
        const activeEventAdminsCount = Number(adminStats.activeEventAdminsCount || 0);

        const combinedActivities = [
            ...recentCheckIns.map((row) => ({
                id: `checkin-${row.id}`,
                eventId: row.event_id,
                studentId: row.student_id,
                action: "Student checked in",
                target: `${row.student_name} - ${row.event_name}`,
                timestamp: new Date(row.activity_time).getTime(),
                time: formatRelativeOrClockTime(row.activity_time),
                status: "success",
            })),
            ...recentCertificates.map((row) => ({
                id: `cert-${row.id}`,
                eventId: row.event_id,
                studentId: row.student_id,
                action: row.status === "sent" ? "Certificate sent" : "Certificate generated",
                target: `${row.student_name} - ${row.event_name}`,
                timestamp: new Date(row.activity_time).getTime(),
                time: formatRelativeOrClockTime(row.activity_time),
                status: "info",
            })),
            ...recentEvents.map((row) => ({
                id: `event-${row.id}`,
                eventId: row.id,
                eventStatus: row.status,
                action:
                    row.status === "approved"
                        ? "Event approved"
                        : row.status === "declined"
                          ? "Event declined"
                          : "New event submitted",
                target: `${row.event_name} (by ${row.admin_name})`,
                timestamp: new Date(row.activity_time).getTime(),
                time: formatRelativeOrClockTime(row.activity_time),
                status: row.status === "approved" ? "success" : "warning",
            })),
        ]
            .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
            .slice(0, 8);

        const pendingActions = [];
        if (pendingEventsCount > 0) {
            pendingActions.push({
                id: "pending-events",
                title: "Event Approvals",
                description: `${pendingEventsCount} event submission${pendingEventsCount === 1 ? "" : "s"} waiting for review`,
                priority: "high",
                count: pendingEventsCount,
                targetIds: pendingEventIds,
            });
        }
        if (pendingRegistrations > 0 && actorContext.role !== "event_admin") {
            pendingActions.push({
                id: "pending-students",
                title: "Pending Student Registrations",
                description: `${pendingRegistrations} student registration${pendingRegistrations === 1 ? "" : "s"} waiting for approval`,
                priority: "high",
                count: pendingRegistrations,
                targetIds: pendingStudentIds,
            });
        }
        if (missingTemplateCount > 0) {
            pendingActions.push({
                id: "missing-templates",
                title: "Missing Certificate Templates",
                description: `${missingTemplateCount} approved seminar${missingTemplateCount === 1 ? "" : "s"} missing a certificate template`,
                priority: "medium",
                count: missingTemplateCount,
                targetIds: missingTemplateEventIds,
            });
        }
        if (unconfiguredEventsCount > 0) {
            pendingActions.push({
                id: "kiosk-config",
                title: "Kiosk Configuration",
                description: `${unconfiguredEventsCount} approved event${unconfiguredEventsCount === 1 ? "" : "s"} without event description/kiosk config`,
                priority: "low",
                count: unconfiguredEventsCount,
                targetIds: unconfiguredEventIds,
            });
        }

        return res.status(200).json({
            summary: {
                pendingRegistrations,
                studentsRegisteredToday,
                totalStudents,
                pendingEventsCount,
                activeEventAdminsCount,
            },
            recentActivities: combinedActivities,
            pendingActions,
        });
    } catch (error) {
        console.error("Dashboard summary error:", error);
        return res.status(500).json({ message: "Failed to retrieve dashboard summary." });
    }
};
