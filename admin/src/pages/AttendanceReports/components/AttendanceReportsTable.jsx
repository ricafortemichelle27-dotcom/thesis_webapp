import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faDownload } from "@fortawesome/free-solid-svg-icons";
import {
  calculateAttendanceRate,
  getAdminInitials,
} from "../utils/attendanceFormatters.js";

/**
 * Renders the desktop table of completed event attendance reports.
 */
function AttendanceReportsTable({
  records,
  isSystemAdmin,
  isLoading,
  loadError,
  onOpenPreview,
}) {
  const columnCount = isSystemAdmin ? 5 : 4;

  return (
    <div className="attendance-table-container">
      <table className="attendance-table">
        <thead>
          <tr>
            <th>EVENT</th>
            {isSystemAdmin && <th>EVENT ADMIN</th>}
            <th>DATE &amp; TIME SAVED</th>
            <th>ATTENDANCE</th>
            <th>ATTENDANCE REPORT</th>
          </tr>
        </thead>

        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={columnCount} style={{ textAlign: "center", padding: "40px" }}>
                Loading attendance reports...
              </td>
            </tr>
          ) : loadError ? (
            <tr>
              <td colSpan={columnCount} style={{ textAlign: "center", padding: "40px" }}>
                {loadError}
              </td>
            </tr>
          ) : records.map((record, index) => {
            const attendanceRate = calculateAttendanceRate(record.present, record.attendees);

            return (
              <tr key={record.id}>
                <td>
                  <div className="event-cell">
                    <div className="event-number">
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div>
                      <div className="event-name">{record.eventName}</div>
                      <div className="event-subtitle">Attendance Record #{record.id}</div>
                    </div>
                  </div>
                </td>

                {isSystemAdmin && (
                  <td>
                    <div className="admin-cell">
                      <div className="admin-avatar">
                        {getAdminInitials(record.eventAdmin)}
                      </div>
                      <span>{record.eventAdmin}</span>
                    </div>
                  </td>
                )}

                <td>
                  <div className="date-cell">
                    <strong>{record.date}</strong>
                    <span>{record.time}</span>
                  </div>
                </td>

                <td>
                  <div className="attendance-cell">
                    <div className="attendance-numbers">
                      <strong>{record.present}</strong>
                      <span>/ {record.attendees}</span>
                    </div>

                    <div className="progress-wrapper">
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{ width: `${attendanceRate}%` }}
                        ></div>
                      </div>

                      <span>{attendanceRate}%</span>
                    </div>

                    <div className="attendance-breakdown">
                      <span className="present-text">{record.present} present</span>
                      <span className="absent-text">{record.absent} absent</span>
                    </div>
                  </div>
                </td>

                <td>
                  <div className="file-cell">
                    <div className="file-icon">
                      <FontAwesomeIcon icon={faDownload} />
                    </div>

                    <div className="file-info">
                      <strong>{record.fileName}</strong>
                      <span>Preview by department or program</span>
                    </div>

                    <button
                      className="download-button"
                      onClick={() => onOpenPreview(record)}
                      title="Preview and download attendance"
                    >
                      Click here to Download Attendance <FontAwesomeIcon icon={faArrowRight} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}

          {!isLoading && !loadError && records.length === 0 && (
            <tr>
              <td colSpan={columnCount} style={{ textAlign: "center", padding: "40px" }}>
                No attendance records found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default AttendanceReportsTable;
