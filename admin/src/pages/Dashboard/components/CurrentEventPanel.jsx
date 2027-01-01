import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faClock,
  faLocationDot,
  faArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import { faCertificate } from "../../../utils/icons.js";
import { formatDashboardDate } from "../utils/dashboardMappers.js";

/**
 * Displays live attendance, latest check-ins, and latest certificate preview for the running event.
 */
function CurrentEventPanel({ currentEvent, onViewAttendance }) {
  return (
    <section className="dashboard-panel current-event-card">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">LIVE MONITORING</p>
          <h3>Current Event</h3>
        </div>
        {currentEvent && (
          <span className="live-badge"><span className="live-dot" />LIVE NOW</span>
        )}
      </div>

      {currentEvent ? (
        <div className="current-event-content">
          <div className="current-event-details">
            <h4>{currentEvent.eventName}</h4>

            <div className="event-meta-grid">
              <div><FontAwesomeIcon icon={faCalendarDays} /><span>{formatDashboardDate(currentEvent.date)}</span></div>
              <div><FontAwesomeIcon icon={faClock} /><span>{currentEvent.time || "—"}</span></div>
              <div><FontAwesomeIcon icon={faLocationDot} /><span>{currentEvent.location || "—"}</span></div>
            </div>

            <div className="live-attendance-box">
              <div>
                <span>Live Attendance</span>
                <strong>{currentEvent.attendees || 0}<small> / {currentEvent.expectedAttendees || 0}</small></strong>
              </div>
              <div className="attendance-progress">
                <div
                  className="attendance-progress-fill"
                  style={{
                    width: `${Math.min(((currentEvent.attendees || 0) / (currentEvent.expectedAttendees || 1)) * 100, 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="latest-attendees">
              <div className="subsection-title">
                <h5>Latest Attendees</h5>
                <button type="button" onClick={onViewAttendance}>
                  View Attendance <FontAwesomeIcon icon={faArrowRight} />
                </button>
              </div>

              {currentEvent.latestAttendees?.length ? (
                <div className="latest-attendee-list">
                  {currentEvent.latestAttendees.map((attendee) => (
                    <div className="latest-attendee-row" key={attendee.id}>
                      <div className="attendee-avatar">{attendee.name?.charAt(0) || "S"}</div>
                      <div><strong>{attendee.name}</strong><span>{attendee.studentId}</span></div>
                      <time>{attendee.time}</time>
                    </div>
                  ))}
                </div>
              ) : <div className="empty-small">No recent check-ins yet.</div>}
            </div>
          </div>

          <div className="certificate-preview">
            <div className="subsection-title">
              <h5>Latest Certificate</h5>
              <FontAwesomeIcon icon={faCertificate} />
            </div>
            {!currentEvent.isSeminar ? (
              <div className="certificate-empty">
                <FontAwesomeIcon icon={faCertificate} />
                <strong>Certificates Disabled</strong>
                <span>Certificates are disabled for non-seminar events.</span>
              </div>
            ) : currentEvent.latestCertificate ? (
              <div className="certificate-preview-box">
                <iframe title="Latest certificate preview" src={currentEvent.latestCertificate} />
              </div>
            ) : (
              <div className="certificate-empty">
                <FontAwesomeIcon icon={faCertificate} />
                <strong>Certificate Preview</strong>
                <span>The latest generated certificate will appear here once issued for this seminar.</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="no-current-event">
          <div className="no-current-event-icon"><FontAwesomeIcon icon={faCalendarDays} /></div>
          <h4>No event is currently happening</h4>
          <p>Live attendance, latest check-ins, and certificate previews will appear here automatically when an approved event is currently running.</p>
        </div>
      )}
    </section>
  );
}

export default CurrentEventPanel;
