/**
 * Displays read-only metadata for the active administrator and portal.
 */
function SystemInformationCard({ currentUser, roleLabel }) {
  return (
    <section className="settings-card">
      <div className="card-heading">
        <div className="card-icon">⚙</div>

        <div>
          <h2>System Information</h2>
          <p>
            Current information about the
            administration portal.
          </p>
        </div>
      </div>

      <div className="system-information">
        <div className="info-row">
          <span>System Name</span>
          <strong>Student Event Attendance System</strong>
        </div>

        <div className="info-row">
          <span>Administrator Name</span>
          <strong>{currentUser?.fullname || currentUser?.name || "—"}</strong>
        </div>

        <div className="info-row">
          <span>Administrator Email</span>
          <strong>{currentUser?.email || "—"}</strong>
        </div>

        <div className="info-row">
          <span>Administrator Role</span>
          <strong className="role-badge">{roleLabel}</strong>
        </div>

        {currentUser?.organization && (
          <div className="info-row">
            <span>Organization</span>
            <strong>{currentUser.organization}</strong>
          </div>
        )}

        <div className="info-row">
          <span>Attendance Method</span>
          <strong>Biometric Fingerprint</strong>
        </div>

        <div className="info-row">
          <span>System Version</span>
          <strong>v1.0.0</strong>
        </div>
      </div>
    </section>
  );
}

export default SystemInformationCard;
