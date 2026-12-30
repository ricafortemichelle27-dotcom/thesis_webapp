/**
 * Shared modal overlay and header shell for Users management dialogs.
 */
function UsersModalShell({ title, subtitle, onClose, children }) {
  return (
    <div
      className="users-modal-overlay"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div className="users-modal" onClick={(e) => e.stopPropagation()}>
        <div className="users-modal-header">
          <div>
            <h3>{title}</h3>
            <p>{subtitle}</p>
          </div>
          <button type="button" className="users-modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default UsersModalShell;
