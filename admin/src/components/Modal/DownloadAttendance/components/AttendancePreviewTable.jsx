/** Tabular preview of individual attendees sorted alphabetically with Time In/Out. */
function AttendancePreviewTable({ attendees = [] }) {
	return (
		<div className="download-attendance-table-container">
			<table className="download-attendance-table">
				<thead>
					<tr>
						<th>#</th>
						<th>ATTENDEE NAME</th>
						<th>STUDENT ID</th>
						<th>DEPARTMENT</th>
						<th>PROGRAM / MAJOR</th>
						<th>YEAR LEVEL</th>
						<th>TIME IN</th>
						<th>TIME OUT</th>
						<th>STATUS</th>
					</tr>
				</thead>
				<tbody>
					{attendees.map((row, index) => {
						const isCompleted =
							row.status === "Completed" || Boolean(row.timeIn && row.timeOut);
						return (
							<tr key={`${row.studentPk ?? row.studentId}-${index}`}>
								<td>{index + 1}</td>
								<td className="attendee-name-cell">{row.fullName || "—"}</td>
								<td>{row.studentId || "—"}</td>
								<td>{row.department || "—"}</td>
								<td>{row.programMajor || "—"}</td>
								<td>{row.yearLevel || "—"}</td>
								<td>{row.timeIn || "—"}</td>
								<td>{row.timeOut || "—"}</td>
								<td>
									<span
										className={`attendance-status-pill ${
											isCompleted ? "is-completed" : "is-incomplete"
										}`}
									>
										{isCompleted ? "Completed" : "Checked In"}
									</span>
								</td>
							</tr>
						);
					})}
					{attendees.length === 0 && (
						<tr>
							<td colSpan="9" className="download-attendance-empty">
								No attendees match the selected filters.
							</td>
						</tr>
					)}
				</tbody>
			</table>
		</div>
	);
}

export default AttendancePreviewTable;
