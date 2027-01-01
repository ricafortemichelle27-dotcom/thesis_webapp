import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteCookie, getCurrentUser } from '../../utils/cookiesUtils.js';
import { clearApiCache } from '../../utils/apiCache.js';
import {
    dismissActivityNotification,
    dismissPendingAction,
} from '../../utils/notificationState.js';
import { subscribeAuthUserUpdated } from '../../utils/liveUpdates.js';
import { FontAwesomeIcon, faBars, faMagnifyingGlass } from '../../utils/icons.js';
import { useHeaderNotifications } from './hooks/useHeaderNotifications.js';
import NotificationsMenu from './components/NotificationsMenu.jsx';
import ProfileMenu from './components/ProfileMenu.jsx';
import './Header.css';

function Header({ onMenuClick }) {
    const navigate = useNavigate();
    const [user, setUser] = useState(() => getCurrentUser());
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

    const isEventAdmin = user?.role === 'event_admin' || user?.role === 'event-admin';
    const eventAdminName = user?.fullname || user?.name || user?.fullName;

    useEffect(() => {
        return subscribeAuthUserUpdated((nextUser) => {
            setUser(nextUser || getCurrentUser());
        });
    }, []);

    const { notifications, pendingCount } = useHeaderNotifications(user);

    const handleLogout = () => {
        clearApiCache();
        deleteCookie('user');
        navigate('/');
    };

    return (
        <header className="header">
            <div className="header-menu">
                <button className="open-menu" type="button" onClick={onMenuClick}>
                    <FontAwesomeIcon icon={faBars} />
                </button>

                <div className="header-search">
                    <FontAwesomeIcon icon={faMagnifyingGlass} />
                    <input type="text" placeholder="Search..." />
                </div>
            </div>

            <div className="header-actions">
                <NotificationsMenu
                    isOpen={isNotificationsOpen}
                    onToggle={() => {
                        setIsNotificationsOpen((prev) => !prev);
                        setIsProfileOpen(false);
                    }}
                    pendingCount={pendingCount}
                    notifications={notifications}
                    onSelectNotification={(item) => {
                        if (item.isPendingAction && item.actionData) {
                            dismissPendingAction(user?.id, item.actionData);
                        } else {
                            dismissActivityNotification(user?.id, item.id);
                        }
                        setIsNotificationsOpen(false);
                        navigate(item.path, {
                            state: item.state
                                ? {
                                      ...item.state,
                                      highlight: item.state.highlight
                                          ? { ...item.state.highlight, nonce: Date.now() }
                                          : undefined,
                                  }
                                : undefined,
                        });
                    }}
                />

                <ProfileMenu
                    isOpen={isProfileOpen}
                    onToggle={() => {
                        setIsProfileOpen((prev) => !prev);
                        setIsNotificationsOpen(false);
                    }}
                    isEventAdmin={isEventAdmin}
                    eventAdminName={eventAdminName}
                    onOpenSettings={() => {
                        setIsProfileOpen(false);
                        navigate('/system-settings');
                    }}
                    onLogout={handleLogout}
                />
            </div>
        </header>
    );
}

export default Header;
