import "./SystemSettings.css";
import { useSystemSettings } from "./hooks/useSystemSettings.js";
import ChangePasswordCard from "./components/ChangePasswordCard.jsx";
import SystemInformationCard from "./components/SystemInformationCard.jsx";

function SystemSettings() {
  const {
    currentUser,
    roleLabel,
    passwordData,
    passwordStrength,
    message,
    handlePasswordChange,
    handleChangePassword,
  } = useSystemSettings();

  return (
    <div className="system-settings-page">
      <div className="settings-layout">
        <div className="settings-main">
          <ChangePasswordCard
            passwordData={passwordData}
            passwordStrength={passwordStrength}
            message={message}
            onPasswordChange={handlePasswordChange}
            onSubmit={handleChangePassword}
          />

          <SystemInformationCard
            currentUser={currentUser}
            roleLabel={roleLabel}
          />
        </div>
      </div>
    </div>
  );
}

export default SystemSettings;
