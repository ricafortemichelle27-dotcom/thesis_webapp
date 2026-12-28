import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faDownload } from "@fortawesome/free-solid-svg-icons";
import {
  calculateAttendanceRate,
  getAdminInitials,
} from "../utils/attendanceFormatters.js";

/**
 * Renders the responsive mobile card view of attendance reports.
 */
function AttendanceMobileList({ records, isSystemAdmin, onOpenPreview }) {
  return (
    <div className="mobile-report-list">
      {records.map((record, index) => {
        const attendanceRate = calculateAttendanceRate(record.present, record.attendees);

        return (
          <div className="mobile-report-card" key={record.id}>
            <div className="mobile-card-top">
              <div className="event-number">
                {String(index + 1).padStart(2, "0")}
              </div>

              <div>
                <h3>{record.eventName}</h3>
                <span>{record.date} • {record.time}</span>
              </div>
            </div>

            {isSystemAdmin && (
              <div className="mobile-card-admin">
                <div className="admin-avatar">
                  {getAdminInitials(record.eventAdmin)}
                </div>
                <span>{record.eventAdmin}</span>
              </div>
            )}

            <div className="mobile-attendance">
              <div className="attendance-numbers">
                <strong>{record.present}</strong>
                <span>/ {record.attendees} present</span>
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
            </div>

            <div className="mobile-file">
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
          </div>
        );
      })}

      {records.length === 0 && (
        <div className="mobile-report-card">
          <p>
            No attendance records found for your
            assigned events.
          </p>
        </div>
      )}
    </div>
  );
}

export default AttendanceMobileList;
