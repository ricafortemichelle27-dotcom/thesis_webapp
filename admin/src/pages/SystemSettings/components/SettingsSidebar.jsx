import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLightbulb, faShieldHalved } from "../../../utils/icons.js";

/**
 * Renders the settings right column with security posture, tips, and preference save/reset actions.
 */
function SettingsSidebar({ isSavingSettings, onSaveSettings, onResetSettings }) {
  return (
    <aside className="settings-sidebar">
      <div className="security-summary">
        <div className="shield">
          <FontAwesomeIcon icon={faShieldHalved} />
        </div>

        <h3>Account Security</h3>

        <p>
          Keep your administrator account secure
          by using a strong and unique password.
        </p>

        <div className="security-line">
          <span></span>
          Password protection enabled
        </div>

        <div className="security-line">
          <span></span>
          Biometric attendance enabled
        </div>

        <div className="security-line">
          <span></span>
          Admin access protected
        </div>
      </div>

      <div className="tips-card">
        <div className="tips-title">
          <FontAwesomeIcon icon={faLightbulb} />
          Security Tips
        </div>

        <ul>
          <li>Use a password that is difficult to guess.</li>
          <li>Never share your administrator password.</li>
          <li>Avoid using the same password on multiple systems.</li>
          <li>Change your password regularly.</li>
        </ul>
      </div>

      <div className="settings-actions">
        <button
          type="button"
          className="save-settings"
          onClick={onSaveSettings}
          disabled={isSavingSettings}
        >
          {isSavingSettings ? "Saving..." : "Save Preferences"}
        </button>

        <button
          type="button"
          className="reset-settings"
          onClick={onResetSettings}
          disabled={isSavingSettings}
        >
          Reset Preferences
        </button>
      </div>
    </aside>
  );
}

export default SettingsSidebar;
