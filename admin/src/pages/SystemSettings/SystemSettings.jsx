import "./SystemSettings.css";
import { useSystemSettings } from "./hooks/useSystemSettings.js";
import ChangePasswordCard from "./components/ChangePasswordCard.jsx";
import AcademicTermCard from "./components/AcademicTermCard.jsx";
import SystemInformationCard from "./components/SystemInformationCard.jsx";

function SystemSettings() {
  const {
    currentUser,
    isSystemAdmin,
    roleLabel,
    passwordData,
    passwordStrength,
    message,
    handlePasswordChange,
    handleChangePassword,
    academicTerm,
    isSavingAcademicTerm,
    academicTermFeedback,
    handleSaveAcademicTerm,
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

          <AcademicTermCard
            term={academicTerm}
            isSystemAdmin={isSystemAdmin}
            isSaving={isSavingAcademicTerm}
            feedback={academicTermFeedback}
            onSave={handleSaveAcademicTerm}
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
