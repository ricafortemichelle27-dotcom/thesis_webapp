/**
 * Subtle, retractable bottom-right dock offering the WIS Photobooth camera trigger
 * only while the event's photobooth window is active.
 */
function EventSideActionsPanel({
  panelOpen,
  onTogglePanel,
  photoboothOpen = false,
  onOpenCamera,
}) {
  if (!photoboothOpen) {
    return null;
  }

  return (
    <aside
      className={`event-details-camera-dock ${panelOpen ? "is-open" : ""}`}
      aria-label="Photobooth camera"
    >
      <button
        type="button"
        className="event-details-camera-tab"
        aria-label={panelOpen ? "Hide camera button" : "Show camera button"}
        aria-expanded={panelOpen}
        onClick={onTogglePanel}
      >
        <i
          className={`fa-solid fa-${panelOpen ? "chevron-right" : "chevron-left"}`}
          aria-hidden="true"
        />
        {!panelOpen && (
          <i className="fa-solid fa-camera event-details-camera-tab-icon" aria-hidden="true" />
        )}
      </button>

      <div className="event-details-camera-tray" aria-hidden={!panelOpen}>
        <button
          type="button"
          className="event-details-camera-action"
          aria-label="Open WIS Photobooth"
          tabIndex={panelOpen ? 0 : -1}
          onClick={onOpenCamera}
        >
          <i className="fa-solid fa-camera" aria-hidden="true" />
          <span>Photobooth</span>
        </button>
      </div>
    </aside>
  );
}

export default EventSideActionsPanel;
