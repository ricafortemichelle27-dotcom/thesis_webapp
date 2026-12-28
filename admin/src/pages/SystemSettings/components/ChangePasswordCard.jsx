import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleCheck,
  faCircleExclamation,
} from "../../../utils/icons.js";
import { PASSWORD_REQUIREMENTS } from "../utils/passwordStrength.js";

/**
 * Renders the Change Password card with password strength feedback.
 */
function ChangePasswordCard({
  passwordData,
  passwordStrength,
  message,
  onPasswordChange,
  onSubmit,
}) {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <section className="settings-card password-card">
      <div className="card-heading">
        <div className="card-icon">🔐</div>

        <div>
          <h2>Change Password</h2>
          <p>Update your System Admin account password.</p>
        </div>
      </div>

      <form className="password-form" onSubmit={onSubmit}>
        <div className="form-group">
          <label htmlFor="currentPassword">Current Password</label>

          <div className="password-input">
            <input
              id="currentPassword"
              name="currentPassword"
              type={showCurrentPassword ? "text" : "password"}
              value={passwordData.currentPassword}
              onChange={onPasswordChange}
              placeholder="Enter current password"
            />

            <button
              type="button"
              className="show-password"
              onClick={() => setShowCurrentPassword((prev) => !prev)}
            >
              {showCurrentPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="newPassword">New Password</label>

          <div className="password-input">
            <input
              id="newPassword"
              name="newPassword"
              type={showNewPassword ? "text" : "password"}
              value={passwordData.newPassword}
              onChange={onPasswordChange}
              placeholder="Enter new password"
            />

            <button
              type="button"
              className="show-password"
              onClick={() => setShowNewPassword((prev) => !prev)}
            >
              {showNewPassword ? "Hide" : "Show"}
            </button>
          </div>

          {passwordData.newPassword && (
            <div className="password-strength">
              <div className="strength-bars">
                {[1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className={
                      bar <= passwordStrength.level
                        ? `strength-active strength-${passwordStrength.level}`
                        : ""
                    }
                  ></span>
                ))}
              </div>

              <span className={`strength-label strength-text-${passwordStrength.level}`}>
                {passwordStrength.label}
              </span>
            </div>
          )}

          <div className="password-requirements">
            {PASSWORD_REQUIREMENTS.map((requirement) => (
              <span key={requirement}>
                <FontAwesomeIcon icon={faCircleCheck} /> {requirement}
              </span>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword">Confirm New Password</label>

          <div className="password-input">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              value={passwordData.confirmPassword}
              onChange={onPasswordChange}
              placeholder="Re-enter new password"
            />

            <button
              type="button"
              className="show-password"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
            >
              {showConfirmPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {message.text && (
          <div className={`settings-message ${message.type}`}>
            <span>
              {message.type === "success"
                ? <FontAwesomeIcon icon={faCircleCheck} />
                : <FontAwesomeIcon icon={faCircleExclamation} />}
            </span>
            {message.text}
          </div>
        )}

        <button type="submit" className="primary-button">
          Change Password
        </button>
      </form>
    </section>
  );
}

export default ChangePasswordCard;
