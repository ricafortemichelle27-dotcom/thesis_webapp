import { FontAwesomeIcon, faBell } from '../../../utils/icons.js';

/** Bell button and dropdown displaying pending action alerts and recent activity. */
function NotificationsMenu({
    isOpen,
    onToggle,
    pendingCount,
    notifications,
    onSelectNotification,
}) {
    return (
        <div className="notifications-menu">
            <button type="button" className="notification-btn" onClick={onToggle}>
                <FontAwesomeIcon icon={faBell} />
                <span className="notification-btn-label">Notifications</span>
                {pendingCount > 0 && <span className="notification-badge">{pendingCount}</span>}
            </button>

            {isOpen && (
                <div className="notifications-dropdown">
                    <div className="notifications-dropdown-header">
                        <strong>Notifications</strong>
                        <span>{notifications.length} items</span>
                    </div>

                    {notifications.length > 0 ? (
                        <div className="notifications-dropdown-list">
                            {notifications.map((item) => (
                                <button
                                    type="button"
                                    key={item.id}
                                    className={`notification-item-btn${item.isReminder ? ' is-reminder' : ''}`}
                                    onClick={() => onSelectNotification(item)}
                                >
                                    <strong>
                                        {item.title}
                                        {item.isReminder && (
                                            <em className="notification-reminder-badge">Reminder</em>
                                        )}
                                    </strong>
                                    <span>{item.description}</span>
                                    <small>{item.time}</small>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="notifications-empty">No recent notifications.</div>
                    )}
                </div>
            )}
        </div>
    );
}

export default NotificationsMenu;
