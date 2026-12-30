/**
 * Expandable floating side rail offering home and (when scheduled) photobooth actions.
 */
function EventSideActionsPanel({
  panelOpen,
  onTogglePanel,
  photoboothOpen = false,
  onOpenCamera,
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

      {photoboothOpen && (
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
      )}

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
