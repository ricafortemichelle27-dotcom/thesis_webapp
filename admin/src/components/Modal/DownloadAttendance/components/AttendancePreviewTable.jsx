/** Tabular preview of filtered department/program/year attendance statistics. */
function AttendancePreviewTable({ previewRows }) {
	return (
		<div className="download-attendance-table-container">
			<table className="download-attendance-table">
				<thead>
					<tr>
						<th>DEPARTMENT</th>
						<th>PROGRAM</th>
						<th>MAJOR</th>
						<th>YEAR LEVEL</th>
						<th>ATTENDEES</th>
						<th>PRESENT</th>
						<th>ABSENT</th>
						<th>RATE</th>
					</tr>
				</thead>
				<tbody>
					{previewRows.map((row) => (
						<tr
							key={`${row.department}-${row.program}-${row.major}-${row.yearLevel}`}
						>
							<td>{row.department}</td>
							<td>{row.program}</td>
							<td>{row.major || "No major"}</td>
							<td>{row.yearLevel || "All Year Levels"}</td>
							<td>{row.attendees}</td>
							<td>{row.present}</td>
							<td>{row.absent}</td>
							<td>
								{row.attendees > 0
									? Math.round((row.present / row.attendees) * 100)
									: 0}
								%
							</td>
						</tr>
					))}
					{previewRows.length === 0 && (
						<tr>
							<td colSpan="8" className="download-attendance-empty">
								No attendance groups match the selected filters.
							</td>
						</tr>
					)}
				</tbody>
			</table>
		</div>
	);
}

export default AttendancePreviewTable;
