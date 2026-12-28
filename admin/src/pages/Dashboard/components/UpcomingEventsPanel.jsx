import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { formatDashboardDate } from "../utils/dashboardMappers.js";

/**
 * Renders the upcoming approved events schedule table.
 */
function UpcomingEventsPanel({ upcomingEvents, isSystemAdmin, onViewAll }) {
  return (
    <section className="dashboard-panel">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">SCHEDULE</p>
          <h3>Upcoming Events</h3>
        </div>
        <button type="button" className="text-action" onClick={onViewAll}>
          View All <FontAwesomeIcon icon={faArrowRight} />
        </button>
      </div>

      {upcomingEvents.length ? (
        <div className="dashboard-table-wrapper">
          <table className="dashboard-table">
            <thead>
              <tr><th>Event</th><th>Date</th><th>Time</th>{isSystemAdmin && <th>Event Admin</th>}<th>Status</th></tr>
            </thead>
            <tbody>
              {upcomingEvents.slice(0, 5).map((event) => (
                <tr key={event.id}>
                  <td><div className="event-name-cell"><strong>{event.eventName}</strong><span>{event.location || "Location not set"}</span></div></td>
                  <td>{formatDashboardDate(event.date)}</td>
                  <td>{event.time || "—"}</td>
                  {isSystemAdmin && <td>{event.eventAdmin || "—"}</td>}
                  <td><span className={`status-badge status-${String(event.status).toLowerCase()}`}>{event.status === "approved" ? "Approved" : event.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state"><FontAwesomeIcon icon={faCalendarDays} /><span>No upcoming events found.</span></div>
      )}
    </section>
  );
}

export default UpcomingEventsPanel;
