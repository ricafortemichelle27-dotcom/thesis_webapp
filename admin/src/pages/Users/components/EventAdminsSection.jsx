import { getAdminInitials } from "../utils/userMappers.js";

/**
 * Renders the Event Admins table, search filter, and lifecycle actions.
 */
function EventAdminsSection({
  eventAdmins,
  filteredEventAdmins,
  isLoadingEventAdmins,
  eventAdminError,
  searchTerm,
  onChangeSearch,
  onOpenAddAdmin,
  onViewAdmin,
  onUpdateAdmin,
  onOpenAssignEvents,
  onToggleStatus,
  onDeleteAdmin,
}) {
  return (
    <div className="users-content">
      <div className="management-card">
        <div className="management-header event-admin-management-header">
          <div>
            <h2>Event Admin Management</h2>
            <p>Manage event administrators and their assigned events</p>
          </div>

          <button
            className="add-event-admin-button"
            onClick={onOpenAddAdmin}
          >
            + Add Event Admin
          </button>
        </div>

        <div className="table-controls">
          <div className="users-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search event admins..."
              value={searchTerm}
              onChange={(e) => onChangeSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table className="users-table event-admin-table">
            <thead>
              <tr>
                <th>Event Admin</th>
                <th>Gmail</th>
                <th>Assigned Events</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {isLoadingEventAdmins ? (
                <tr>
                  <td colSpan="5" className="empty-table">
                    Loading Event Admins...
                  </td>
                </tr>
              ) : eventAdminError ? (
                <tr>
                  <td colSpan="5" className="empty-table">
                    {eventAdminError}
                  </td>
                </tr>
              ) : filteredEventAdmins.length > 0 ? (
                filteredEventAdmins.map((admin) => (
                  <tr key={admin.id}>
                    <td>
                      <div className="admin-profile">
                        <div className="admin-avatar">
                          {getAdminInitials(admin.fullname)}
                        </div>
                        <strong>{admin.fullname}</strong>
                      </div>
                    </td>

                    <td>{admin.email}</td>

                    <td>
                      <div className="assigned-events">
                        <strong>
                          {Number(admin.assigned_events_count || 0)}{" "}
                          {Number(admin.assigned_events_count || 0) === 1 ? "Event" : "Events"}
                        </strong>

                        <button
                          type="button"
                          className="view-assigned-link"
                          onClick={() => onViewAdmin(admin)}
                        >
                          View Assigned
                        </button>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`admin-status ${(admin.status || "inactive").toLowerCase()}`}
                      >
                        {admin.status === "active" ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="user-actions">
                        <button
                          className="user-action-button view"
                          title="View Event Admin"
                          onClick={() => onViewAdmin(admin)}
                        >
                          👁
                        </button>

                        <button
                          className="user-action-button edit"
                          title="Update Event Admin"
                          onClick={() => onUpdateAdmin(admin)}
                        >
                          ✎
                        </button>

                        <button
                          className="user-action-button event"
                          title="Assign Events"
                          onClick={() => onOpenAssignEvents(admin)}
                        >
                          📅
                        </button>

                        <button
                          className={
                            admin.status === "active"
                              ? "status-toggle active"
                              : "status-toggle inactive"
                          }
                          title="Activate / Deactivate"
                          onClick={() => onToggleStatus(admin)}
                        >
                          <span></span>
                        </button>

                        <button
                          className="user-action-button delete"
                          title="Delete Event Admin"
                          onClick={() => onDeleteAdmin(admin.id)}
                        >
                          🗑
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="empty-table">
                    No event administrators found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <p>
            Showing {filteredEventAdmins.length} of{" "}
            {eventAdmins.length} event administrators
          </p>
        </div>
      </div>
    </div>
  );
}

export default EventAdminsSection;
