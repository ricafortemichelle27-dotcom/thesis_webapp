/**
 * Expandable floating side rail offering photobooth, late attendance, checkout, and home actions.
 */
function EventSideActionsPanel({
  panelOpen,
  onTogglePanel,
  onOpenCamera,
  lateAttendanceOpen,
  attendanceOutOpen,
  onSideAttendance,
  onRequestHome,
}) {
  return (
    <aside
      className={`event-details-side-panel ${panelOpen ? "expanded" : ""}`}
      aria-label="Quick actions"
    >
      <button
        type="button"
        className="event-details-panel-toggle"
        aria-label={panelOpen ? "Collapse quick actions" : "Expand quick actions"}
        onClick={onTogglePanel}
      >
        <i className={`fa-solid fa-${panelOpen ? "angles-right" : "angles-left"}`} />
        {panelOpen && <span>Close</span>}
      </button>

      <button
        type="button"
        className="event-details-side-camera"
        aria-label="Open WIS Photobooth"
        title="Camera"
        onClick={onOpenCamera}
      >
        <i className="fa-solid fa-camera" />
        {panelOpen && <span>Camera</span>}
      </button>

      <button
        type="button"
        className="event-details-side-attendance late"
        disabled={!lateAttendanceOpen}
        aria-label="Late Attendance IN"
        title={lateAttendanceOpen ? "Scan fingerprint for Late Attendance IN" : "Late attendance is currently unavailable"}
        onClick={() => onSideAttendance("late-in")}
      >
        <i className="fa-solid fa-fingerprint" />
        {panelOpen && <span>Late IN</span>}
      </button>

      <button
        type="button"
        className="event-details-side-attendance out"
        disabled={!attendanceOutOpen}
        aria-label="Attendance OUT"
        title={attendanceOutOpen ? "Scan fingerprint for Attendance OUT" : "Available 30 mins before the event ends"}
        onClick={() => onSideAttendance("out")}
      >
        <i className="fa-solid fa-right-from-bracket" />
        {panelOpen && <span>Attendance OUT</span>}
      </button>

      <button
        type="button"
        className="event-details-side-home"
        aria-label="Go to home page"
        title="Home"
        onClick={onRequestHome}
      >
        <i className="fa-solid fa-house" />
        {panelOpen && <span>Home</span>}
      </button>
    </aside>
  );
}

export default EventSideActionsPanel;
