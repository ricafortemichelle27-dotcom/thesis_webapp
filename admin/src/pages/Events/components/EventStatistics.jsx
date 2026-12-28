import {
  FontAwesomeIcon,
  faCircleCheck,
  faClock,
  faTrash,
} from "../../../utils/icons.js";

/**
 * Displays System Admin pending, approved, and declined event counts.
 */
function EventStatistics({ pendingCount, approvedCount, declinedCount }) {
  return (
    <div className="event-statistics">
      <div className="event-stat-card pending-stat">
        <div className="stat-icon">
          <FontAwesomeIcon icon={faClock} />
        </div>
        <div>
          <span className="stat-label">Pending</span>
          <strong>{pendingCount}</strong>
        </div>
      </div>

      <div className="event-stat-card approved-stat">
        <div className="stat-icon">
          <FontAwesomeIcon icon={faCircleCheck} />
        </div>
        <div>
          <span className="stat-label">Approved</span>
          <strong>{approvedCount}</strong>
        </div>
      </div>

      <div className="event-stat-card deleted-stat">
        <div className="stat-icon">
          <FontAwesomeIcon icon={faTrash} />
        </div>
        <div>
          <span className="stat-label">Declined</span>
          <strong>{declinedCount}</strong>
        </div>
      </div>
    </div>
  );
}

export default EventStatistics;
