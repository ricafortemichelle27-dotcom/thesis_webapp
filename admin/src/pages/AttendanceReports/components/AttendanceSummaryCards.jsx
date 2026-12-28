import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faChartColumn,
  faUserCheck,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";

/**
 * Displays aggregate event, attendee, present, and attendance-rate cards.
 */
function AttendanceSummaryCards({ summary, isEventAdmin }) {
  return (
    <div className="attendance-summary">
      <div className="summary-card">
        <div className="summary-icon events-icon">
          <FontAwesomeIcon icon={faCalendarDays} />
        </div>

        <div className="summary-content">
          <span className="summary-label">Events Recorded</span>
          <strong>{summary.totalEvents}</strong>
          <small>
            {isEventAdmin ? "Your completed events" : "All completed events"}
          </small>
        </div>
      </div>

      <div className="summary-card">
        <div className="summary-icon attendees-icon">
          <FontAwesomeIcon icon={faUsers} />
        </div>

        <div className="summary-content">
          <span className="summary-label">Expected Attendees</span>
          <strong>{summary.totalAttendees}</strong>
          <small>
            {isEventAdmin ? "Across your events" : "Across all events"}
          </small>
        </div>
      </div>

      <div className="summary-card">
        <div className="summary-icon present-icon">
          <FontAwesomeIcon icon={faUserCheck} />
        </div>

        <div className="summary-content">
          <span className="summary-label">Present</span>
          <strong>{summary.totalPresent}</strong>
          <small>Successfully recorded</small>
        </div>
      </div>

      <div className="summary-card">
        <div className="summary-icon rate-icon">
          <FontAwesomeIcon icon={faChartColumn} />
        </div>

        <div className="summary-content">
          <span className="summary-label">Attendance Rate</span>
          <strong>{summary.overallRate}%</strong>
          <small>Overall attendance</small>
        </div>
      </div>
    </div>
  );
}

export default AttendanceSummaryCards;
