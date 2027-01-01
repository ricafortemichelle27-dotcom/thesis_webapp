import { buildAttendanceXlsx } from "./buildAttendanceXlsx.js";

function sanitizeFilenamePart(value, fallback) {
	const cleaned = String(value || fallback)
		.trim()
		.replace(/[^A-Za-z0-9]+/g, "_")
		.replace(/^_+|_+$/g, "");
	return cleaned || fallback;
}

/** Build and trigger a browser download of the formatted alphabetical attendee Excel (.xlsx) report. */
export function exportAttendanceReport(report, attendees, filterLabel = "All Departments") {
	if (!report || !Array.isArray(attendees) || attendees.length === 0) return;

	const bytes = buildAttendanceXlsx(report, attendees, filterLabel);
	const blob = new Blob([bytes], {
		type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
	});
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	const safeEventName = sanitizeFilenamePart(report.eventName, "Event");
	const safeFilter = sanitizeFilenamePart(filterLabel, "All_Departments");
	link.href = url;
	link.download = `${safeEventName}_${safeFilter}_Attendance_Report.xlsx`;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

/** Backward-compatible alias for triggering the formatted attendance report download. */
export function exportAttendanceCsv(report, attendees, filterLabel = "All Departments") {
	exportAttendanceReport(report, attendees, filterLabel);
}
