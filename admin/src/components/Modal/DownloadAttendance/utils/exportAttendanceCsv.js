/** Build and trigger a browser download of filtered attendance group rows as CSV. */
export function exportAttendanceCsv(report, previewRows, departmentFilter) {
	if (!report || previewRows.length === 0) return;

	const reportContent = [
		"Event,Department,Program,Major,Year Level,Attendees,Present,Absent,Attendance Rate",
		...previewRows.map((row) =>
			[
				report.eventName,
				row.department,
				row.program,
				row.major || "",
				row.yearLevel || "All Year Levels",
				row.attendees,
				row.present,
				row.absent,
				`${row.attendees > 0 ? Math.round((row.present / row.attendees) * 100) : 0}%`,
			]
				.map((value) => `"${String(value).replaceAll('"', '""')}"`)
				.join(",")
		),
	].join("\n");

	const blob = new Blob([reportContent], { type: "text/csv" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	const departmentLabel = departmentFilter === "ALL" ? "All_Departments" : departmentFilter;
	link.href = url;
	link.download = `${report.eventName.replaceAll(" ", "_")}_${departmentLabel}.csv`;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}
