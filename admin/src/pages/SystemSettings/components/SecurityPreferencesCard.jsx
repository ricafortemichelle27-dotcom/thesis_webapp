import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faShieldHalved } from "../../../utils/icons.js";

/**
 * Renders administrator security toggle preferences.
 */
function SecurityPreferencesCard({ settings, onToggleSetting }) {
  return (
    <section className="settings-card">
      <div className="card-heading">
        <div className="card-icon">
          <FontAwesomeIcon icon={faShieldHalved} />
        </div>

        <div>
          <h2>Security Preferences</h2>
          <p>
            Configure basic security behavior for
            administrator accounts.
          </p>
        </div>
      </div>

      <div className="setting-option">
        <div className="setting-info">
          <strong>Automatic Logout</strong>
          <span>
            Automatically log out after a period
            of inactivity.
          </span>
        </div>

        <button
          type="button"
          className={`toggle ${settings.autoLogout ? "toggle-on" : ""}`}
          onClick={() => onToggleSetting("autoLogout")}
        >
          <span></span>
        </button>
      </div>

      <div className="setting-option">
        <div className="setting-info">
          <strong>Login Notifications</strong>
          <span>
            Notify the administrator when a new
            login occurs.
          </span>
        </div>

        <button
          type="button"
          className={`toggle ${settings.loginAlerts ? "toggle-on" : ""}`}
          onClick={() => onToggleSetting("loginAlerts")}
        >
          <span></span>
        </button>
      </div>
    </section>
  );
}

export default SecurityPreferencesCard;
