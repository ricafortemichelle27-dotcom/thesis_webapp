import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload } from "@fortawesome/free-solid-svg-icons";
import { departmentOptions } from "../../../../utils/academicStructure.js";

const yearLevels = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

/** Cascading academic filter dropdowns and CSV download action button. */
function AttendanceFilterBar({
	department,
	program,
	major,
	yearLevel,
	availablePrograms,
	availableMajors,
	onDepartmentChange,
	onProgramChange,
	onMajorChange,
	onYearLevelChange,
	onDownload,
	canDownload,
}) {
	return (
		<div className="download-attendance-controls">
			<label>
				Department
				<select value={department} onChange={onDepartmentChange}>
					<option value="ALL">All Departments</option>
					{departmentOptions.map((item) => (
						<option key={item} value={item}>
							{item}
						</option>
					))}
				</select>
			</label>

			<label>
				Program
				<select
					value={program}
					onChange={onProgramChange}
					disabled={department === "ALL"}
				>
					<option value="ALL">All Programs</option>
					{availablePrograms.map((item) => (
						<option key={item.name} value={item.name}>
							{item.name}
						</option>
					))}
				</select>
			</label>

			<label>
				Major
				<select
					value={major}
					onChange={onMajorChange}
					disabled={
						department === "ALL" ||
						program === "ALL" ||
						availableMajors.length === 0
					}
				>
					<option value="ALL">
						{availableMajors.length === 0 ? "Not applicable" : "All Majors"}
					</option>
					{availableMajors.map((item) => (
						<option key={item} value={item}>
							{item}
						</option>
					))}
				</select>
			</label>

			<label>
				Year Level
				<select
					value={yearLevel}
					onChange={onYearLevelChange}
					disabled={
						department === "ALL" ||
						program === "ALL" ||
						(availableMajors.length > 0 && major === "ALL")
					}
				>
					<option value="ALL">All Year Levels</option>
					{yearLevels.map((item) => (
						<option key={item} value={item}>
							{item}
						</option>
					))}
				</select>
			</label>

			<button
				type="button"
				className="download-attendance-button"
				onClick={onDownload}
				disabled={!canDownload}
			>
				<FontAwesomeIcon icon={faDownload} />
				Download
			</button>
		</div>
	);
}

export default AttendanceFilterBar;
