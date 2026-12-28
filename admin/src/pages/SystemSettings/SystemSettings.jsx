import "./SystemSettings.css";
import { useSystemSettings } from "./hooks/useSystemSettings.js";
import ChangePasswordCard from "./components/ChangePasswordCard.jsx";
import SecurityPreferencesCard from "./components/SecurityPreferencesCard.jsx";
import SystemInformationCard from "./components/SystemInformationCard.jsx";
import SettingsSidebar from "./components/SettingsSidebar.jsx";

function SystemSettings() {
  const {
    currentUser,
    roleLabel,
    passwordData,
    passwordStrength,
    settings,
    isSavingSettings,
    message,
    handlePasswordChange,
    handleChangePassword,
    handleSettingChange,
    handleSaveSettings,
    handleResetSettings,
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

          <SecurityPreferencesCard
            settings={settings}
            onToggleSetting={handleSettingChange}
          />

          <SystemInformationCard
            currentUser={currentUser}
            roleLabel={roleLabel}
          />
        </div>

        <SettingsSidebar
          isSavingSettings={isSavingSettings}
          onSaveSettings={handleSaveSettings}
          onResetSettings={handleResetSettings}
        />
      </div>
    </div>
  );
}

export default SystemSettings;
