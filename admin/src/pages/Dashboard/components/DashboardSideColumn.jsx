import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faArrowRight,
  faPlus,
  faUserPlus,
} from "@fortawesome/free-solid-svg-icons";
import { faCertificate } from "../../../utils/icons.js";
import { buildPendingActionNavigation } from "../../../utils/notificationNavigation.js";
import { getActivityIcon } from "../utils/dashboardMappers.js";

/**
 * Renders the dashboard right rail: pending actions, recent activities, and quick actions.
 */
function DashboardSideColumn({
  pendingActions,
  recentActivities,
  isSystemAdmin,
  onDismissPendingAction,
  onNavigate,
}) {
  return (
    <aside className="event-side-column">
      <section className="dashboard-panel side-panel">
        <div className="panel-heading">
          <div><p className="section-kicker">ATTENTION</p><h3>Pending Actions</h3></div>
          <FontAwesomeIcon className="panel-heading-icon" icon={faBell} />
        </div>
        <div className="pending-action-list">
          {pendingActions.length > 0 ? (
            pendingActions.map((action) => (
              <button
                type="button"
                className={`pending-action-item${action.isReminder ? " is-reminder" : ""}`}
                key={action.id}
                onClick={() => {
                  onDismissPendingAction?.(action);
                  const nav = buildPendingActionNavigation(action);
                  onNavigate(nav.path, { state: nav.state });
                }}
              >
                <span className="pending-action-icon"><FontAwesomeIcon icon={action.icon} /></span>
                <span className="pending-action-copy">
                  <strong>
                    {action.title}
                    {action.isReminder && (
                      <span className="pending-action-reminder-badge">Reminder</span>
                    )}
                  </strong>
                  <small>{action.description}</small>
                </span>
                <FontAwesomeIcon className="pending-action-arrow" icon={faArrowRight} />
              </button>
            ))
          ) : (
            <div className="empty-small">No pending actions right now.</div>
          )}
        </div>
      </section>

      <section className="dashboard-panel side-panel">
        <div className="panel-heading">
          <div><p className="section-kicker">SYSTEM ACTIVITY</p><h3>Recent Activities</h3></div>
        </div>
        <div className="activity-list">
          {recentActivities.length > 0 ? (
            recentActivities.map((activity) => (
              <div className="activity-item" key={activity.id}>
                <div className="activity-icon"><FontAwesomeIcon icon={getActivityIcon(activity.type)} /></div>
                <div className="activity-copy">
                  <strong>{activity.title}</strong>
                  <p>{activity.description}</p>
                  <time>{activity.time}</time>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-small">No recent activities yet.</div>
          )}
        </div>
      </section>

      <section className="dashboard-panel side-panel quick-actions-panel">
        <div className="panel-heading">
          <div><p className="section-kicker">SHORTCUTS</p><h3>Quick Actions</h3></div>
          <FontAwesomeIcon className="panel-heading-icon" icon={faPlus} />
        </div>

        <div className="quick-actions-list">
          <button type="button" className="quick-action-button" onClick={() => onNavigate("/events")}>
            <span><FontAwesomeIcon icon={faPlus} /></span>
            <div><strong>Create Event</strong><small>Add a new event</small></div>
            <FontAwesomeIcon className="quick-action-arrow" icon={faArrowRight} />
          </button>

          {isSystemAdmin && (
            <button type="button" className="quick-action-button" onClick={() => onNavigate("/users")}>
              <span><FontAwesomeIcon icon={faUserPlus} /></span>
              <div><strong>Add Event Admin</strong><small>Create an event administrator</small></div>
              <FontAwesomeIcon className="quick-action-arrow" icon={faArrowRight} />
            </button>
          )}

          <button type="button" className="quick-action-button" onClick={() => onNavigate("/certificates")}>
            <span><FontAwesomeIcon icon={faCertificate} /></span>
            <div><strong>Certificates</strong><small>Manage certificate templates</small></div>
            <FontAwesomeIcon className="quick-action-arrow" icon={faArrowRight} />
          </button>
        </div>
      </section>
    </aside>
  );
}

export default DashboardSideColumn;
