import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFileCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { formatDashboardDate } from "../utils/dashboardMappers.js";

/**
 * Renders the active-semester event history summary table (max 5 rows) with a View History trigger.
 */
function EventHistoryPanel({ eventHistory, academicTerm, onViewHistory }) {
  const termLabel =
    academicTerm?.schoolYear && academicTerm?.semester
      ? `S.Y. ${academicTerm.schoolYear} • ${academicTerm.semester}`
      : "CURRENT SEMESTER";

  return (
    <section className="dashboard-panel">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">{termLabel}</p>
          <h3>Event History</h3>
        </div>
      </div>

      {eventHistory.length ? (
        <div className="dashboard-table-wrapper">
          <table className="dashboard-table history-table">
            <thead><tr><th>Event</th><th>Date</th><th>Attendance</th><th>Certificates</th></tr></thead>
            <tbody>
              {eventHistory.slice(0, 5).map((event) => (
                <tr key={event.id}>
                  <td><div className="event-name-cell"><strong>{event.eventName}</strong><span>{event.location || "—"}</span></div></td>
                  <td>{formatDashboardDate(event.date)}</td>
                  <td><strong>{Number(event.attendees || 0).toLocaleString()}</strong><span className="table-muted"> / {Number(event.expectedAttendees || 0).toLocaleString()}</span></td>
                  <td>{Number(event.certificates || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state"><FontAwesomeIcon icon={faFileCircleCheck} /><span>No event history for this semester yet.</span></div>
      )}

      {onViewHistory && (
        <div className="panel-footer">
          <button
            type="button"
            className="text-action history-view-all-btn"
            onClick={onViewHistory}
          >
            View History
          </button>
        </div>
      )}
    </section>
  );
}

export default EventHistoryPanel;
