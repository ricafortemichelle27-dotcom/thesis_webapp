import { organizations } from "../../../components/Modal/AddAdmin/AddAdmin";
import UsersModalShell from "./UsersModalShell.jsx";

/**
 * View and Edit dialogs for Event Admin accounts.
 */
function AdminModals({
  viewingAdmin,
  onCloseView,
  editingAdmin,
  onCloseEdit,
  adminForm,
  setAdminForm,
  onSaveEdit,
  modalError,
}) {
  return (
    <>
      {viewingAdmin && (
        <UsersModalShell
          title="Event Admin Details"
          subtitle={viewingAdmin.email}
          onClose={onCloseView}
        >
          <div className="users-modal-body">
            <div className="users-detail-grid">
              <div><span>Full Name</span><strong>{viewingAdmin.fullname}</strong></div>
              <div><span>Email</span><strong>{viewingAdmin.email}</strong></div>
              <div><span>Organization</span><strong>{viewingAdmin.organization || "—"}</strong></div>
              <div><span>Status</span><strong>{viewingAdmin.status === "active" ? "Active" : "Inactive"}</strong></div>
            </div>
            <div className="users-assigned-list">
              <h4>
                Assigned Events ({viewingAdmin.assigned_events?.length ?? Number(viewingAdmin.assigned_events_count || 0)})
              </h4>
              {viewingAdmin.assigned_events?.length ? (
                <ul>
                  {viewingAdmin.assigned_events.map((ev) => (
                    <li key={ev.id}>
                      <strong>{ev.event_name}</strong>
                      <span>{ev.event_date} • {ev.status}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="users-empty-note">No events assigned yet.</p>
              )}
            </div>
          </div>
        </UsersModalShell>
      )}

      {editingAdmin && (
        <UsersModalShell
          title="Update Event Admin"
          subtitle={editingAdmin.email}
          onClose={onCloseEdit}
        >
          <form className="users-modal-form" onSubmit={onSaveEdit}>
            {modalError && <div className="users-modal-error">{modalError}</div>}
            <div className="users-form-grid single">
              <label>
                Full Name
                <input
                  type="text"
                  value={adminForm.fullname}
                  onChange={(e) => setAdminForm({ ...adminForm, fullname: e.target.value })}
                  required
                />
              </label>
              <label>
                Gmail Address
                <input
                  type="email"
                  value={adminForm.email}
                  onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                  required
                />
              </label>
              <label>
                Organization
                <select
                  value={adminForm.organization}
                  onChange={(e) => setAdminForm({ ...adminForm, organization: e.target.value })}
                  required
                >
                  <option value="">Select organization</option>
                  {organizations.map((org) => (
                    <option key={org} value={org}>{org}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="users-modal-actions">
              <button type="button" className="users-modal-cancel" onClick={onCloseEdit}>Cancel</button>
              <button type="submit" className="users-modal-save">Save Changes</button>
            </div>
          </form>
        </UsersModalShell>
      )}
    </>
  );
}

export default AdminModals;
