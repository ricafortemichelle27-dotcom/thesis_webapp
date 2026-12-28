import {
  FontAwesomeIcon,
  faMagnifyingGlass,
} from "../../../utils/icons.js";

/**
 * Renders role-specific status filter tabs, search input, Add Event, and History actions.
 */
function EventToolbar({
  isSystemAdmin,
  isEventAdmin,
  activeTab,
  onSelectTab,
  searchTerm,
  onChangeSearch,
  totalVisibleCount,
  pendingCount,
  approvedCount,
  declinedCount,
  onAddEvent,
  onOpenHistory,
}) {
  const tabs = isSystemAdmin
    ? [
        { key: "pending", label: "Pending", count: pendingCount },
        { key: "approved", label: "Approved", count: approvedCount },
        { key: "declined", label: "Declined", count: declinedCount },
      ]
    : [
        { key: "all", label: "All", count: totalVisibleCount },
        { key: "pending", label: "Pending", count: pendingCount },
        { key: "approved", label: "Approved", count: approvedCount },
        { key: "declined", label: "Declined", count: declinedCount },
      ];

  return (
    <div className={isEventAdmin ? "event-toolbar event-admin-toolbar" : "event-toolbar"}>
      <div className="event-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`event-tab ${activeTab === tab.key ? "active" : ""}`}
            onClick={() => onSelectTab(tab.key)}
          >
            {tab.label}
            <span className="tab-count">{tab.count}</span>
          </button>
        ))}
      </div>

      <div className="event-toolbar-actions">
        <div className="event-search">
          <FontAwesomeIcon icon={faMagnifyingGlass} />
          <input
            type="text"
            placeholder={isSystemAdmin ? "Search events or admin..." : "Search your events..."}
            value={searchTerm}
            onChange={(e) => onChangeSearch(e.target.value)}
          />
        </div>

        {isEventAdmin && (
          <button
            type="button"
            className="add-event-btn"
            onClick={onAddEvent}
          >
            <span aria-hidden="true">+</span>
            Add Event
          </button>
        )}

        <button
          type="button"
          className={isEventAdmin ? "history-btn history-btn-gold" : "history-btn"}
          onClick={onOpenHistory}
        >
          <span aria-hidden="true">⏱</span>
          History
        </button>
      </div>
    </div>
  );
}

export default EventToolbar;
