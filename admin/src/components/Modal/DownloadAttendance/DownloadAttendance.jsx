import { useState } from "react";
import { getMajors, getPrograms } from "../../../utils/academicStructure.js";
import AttendanceFilterBar from "./components/AttendanceFilterBar.jsx";
import AttendancePreviewTable from "./components/AttendancePreviewTable.jsx";
import { exportAttendanceCsv } from "./utils/exportAttendanceCsv.js";
import "./DownloadAttendance.css";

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
	const previewRows = report.departmentBreakdown.filter(
		(row) =>
			(department === "ALL" || row.department === department) &&
			(program === "ALL" || row.program === program) &&
			(major === "ALL" || row.major === major) &&
			(yearLevel === "ALL" || row.yearLevel === yearLevel)
	);

	const handleDepartmentChange = (event) => {
		setDepartment(event.target.value);
		setProgram("ALL");
		setMajor("ALL");
		setYearLevel("ALL");
	};

	const handleProgramChange = (event) => {
		setProgram(event.target.value);
		setMajor("ALL");
		setYearLevel("ALL");
	};

	const handleMajorChange = (event) => {
		setMajor(event.target.value);
		setYearLevel("ALL");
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
					onDownload={() => exportAttendanceCsv(report, previewRows, department)}
					canDownload={previewRows.length > 0}
				/>

				<div className="download-attendance-label">
					<strong>{department === "ALL" ? "All Departments" : department}</strong>
					<span>{previewRows.length} attendance groups</span>
				</div>

				<AttendancePreviewTable previewRows={previewRows} />
			</div>
		</div>
	);
}

export default DownloadAttendance;
