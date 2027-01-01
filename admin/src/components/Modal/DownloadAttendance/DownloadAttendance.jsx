import { useState } from "react";
import { getMajors, getPrograms } from "../../../utils/academicStructure.js";
import AttendanceFilterBar from "./components/AttendanceFilterBar.jsx";
import AttendancePreviewTable from "./components/AttendancePreviewTable.jsx";
import { exportAttendanceReport } from "./utils/exportAttendanceCsv.js";
import "./DownloadAttendance.css";

function compareAttendeesAlphabetically(a, b) {
	const opts = { sensitivity: "base" };
	return (
		String(a.lastName || a.fullName || "").localeCompare(
			String(b.lastName || b.fullName || ""),
			"en",
			opts
		) ||
		String(a.firstName || "").localeCompare(String(b.firstName || ""), "en", opts) ||
		String(a.middleName || "").localeCompare(String(b.middleName || ""), "en", opts) ||
		String(a.studentId || "").localeCompare(String(b.studentId || ""), "en", opts)
	);
}

function DownloadAttendance({ report, onClose }) {
	const [department, setDepartment] = useState("ALL");
	const [program, setProgram] = useState("ALL");
	const [major, setMajor] = useState("ALL");
	const [yearLevel, setYearLevel] = useState("ALL");

	if (!report) {
		return null;
	}

	const availablePrograms = getPrograms(department === "ALL" ? "" : department);
	const availableMajors = getMajors(
		department === "ALL" ? "" : department,
		program === "ALL" ? "" : program
	);

	const attendeeRecords = Array.isArray(report.attendeeRecords) ? report.attendeeRecords : [];
	const filteredAttendees = attendeeRecords
		.filter((row) => {
			const programText = String(row.programMajor || "");
			const matchesDepartment = department === "ALL" || row.department === department;
			const matchesProgram =
				program === "ALL" ||
				programText === program ||
				programText.startsWith(program);
			const matchesMajor =
				major === "ALL" ||
				programText.toLowerCase().includes(major.toLowerCase());
			const matchesYearLevel = yearLevel === "ALL" || row.yearLevel === yearLevel;
			return matchesDepartment && matchesProgram && matchesMajor && matchesYearLevel;
		})
		.sort(compareAttendeesAlphabetically);

	const completedCount = filteredAttendees.filter(
		(row) => row.status === "Completed" || (row.timeIn && row.timeOut)
	).length;

	const activeFilterParts = [
		department !== "ALL" ? department : null,
		program !== "ALL" ? program : null,
		major !== "ALL" ? major : null,
		yearLevel !== "ALL" ? yearLevel : null,
	].filter(Boolean);
	const filterLabel =
		activeFilterParts.length > 0 ? activeFilterParts.join(" • ") : "All Departments";

	const handleDepartmentChange = (event) => {
		setDepartment(event.target.value);
		setProgram("ALL");
		setMajor("ALL");
		setYearLevel("ALL");
	};

	const handleProgramChange = (event) => {
		setProgram(event.target.value);
		setMajor("ALL");
	};

	const handleMajorChange = (event) => {
		setMajor(event.target.value);
	};

	return (
		<div className="download-attendance-overlay" role="dialog" aria-modal="true">
			<div className="download-attendance-modal">
				<div className="download-attendance-header">
					<div>
						<span className="download-attendance-eyebrow">ATTENDANCE PREVIEW</span>
						<h2>{report.eventName}</h2>
						<p>
							{report.date} at {report.time}
						</p>
					</div>

					<button
						type="button"
						className="download-attendance-close"
						onClick={onClose}
						aria-label="Close attendance preview"
					>
						×
					</button>
				</div>

				<AttendanceFilterBar
					department={department}
					program={program}
					major={major}
					yearLevel={yearLevel}
					availablePrograms={availablePrograms}
					availableMajors={availableMajors}
					onDepartmentChange={handleDepartmentChange}
					onProgramChange={handleProgramChange}
					onMajorChange={handleMajorChange}
					onYearLevelChange={(event) => setYearLevel(event.target.value)}
					onDownload={() => exportAttendanceReport(report, filteredAttendees, filterLabel)}
					canDownload={filteredAttendees.length > 0}
				/>

				<div className="download-attendance-label">
					<strong>{filterLabel}</strong>
					<span>
						{filteredAttendees.length}{" "}
						{filteredAttendees.length === 1 ? "attendee" : "attendees"} ({completedCount}{" "}
						completed IN &amp; OUT)
					</span>
				</div>

				<AttendancePreviewTable attendees={filteredAttendees} />
			</div>
		</div>
	);
}

export default DownloadAttendance;
