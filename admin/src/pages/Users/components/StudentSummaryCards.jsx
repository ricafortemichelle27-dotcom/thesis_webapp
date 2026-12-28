import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleCheck,
  faCircleExclamation,
  faClock,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";

/**
 * Displays aggregate student registration counts across Pending, Approved, and Rejected states.
 */
function StudentSummaryCards({ counts }) {
  return (
    <div className="user-summary-cards">
      <div className="user-summary-card">
        <div className="summary-card-icon">
          <FontAwesomeIcon icon={faUsers} />
        </div>
        <div>
          <p>Total Registrations</p>
          <h2>{counts.total}</h2>
        </div>
      </div>

      <div className="user-summary-card">
        <div className="summary-card-icon pending">
          <FontAwesomeIcon icon={faClock} />
        </div>
        <div>
          <p>Pending</p>
          <h2>{counts.Pending}</h2>
        </div>
      </div>

      <div className="user-summary-card">
        <div className="summary-card-icon approved">
          <FontAwesomeIcon icon={faCircleCheck} />
        </div>
        <div>
          <p>Approved</p>
          <h2>{counts.Approved}</h2>
        </div>
      </div>

      <div className="user-summary-card">
        <div className="summary-card-icon rejected">
          <FontAwesomeIcon icon={faCircleExclamation} />
        </div>
        <div>
          <p>Rejected</p>
          <h2>{counts.Rejected}</h2>
        </div>
      </div>
    </div>
  );
}

export default StudentSummaryCards;
