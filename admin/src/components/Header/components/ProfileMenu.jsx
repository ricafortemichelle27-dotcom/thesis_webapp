import {
    FontAwesomeIcon,
    faChevronDown,
    faRightFromBracket,
    faUser,
} from '../../../utils/icons.js';

/** Admin profile menu trigger and dropdown for settings navigation and logout. */
function ProfileMenu({
    isOpen,
    onToggle,
    isEventAdmin,
    eventAdminName,
    onOpenSettings,
    onLogout,
}) {
    return (
        <div className="profile-menu">
            <button type="button" className="profile-btn" onClick={onToggle}>
                <FontAwesomeIcon icon={faUser} />
                <FontAwesomeIcon icon={faChevronDown} />
            </button>

            {isOpen && (
                <div className="profile-dropdown">
                    <button className="settings-btn" type="button" onClick={onOpenSettings}>
                        Profile
                    </button>

                    {isEventAdmin && eventAdminName && (
                        <div className="profile-admin-name">{eventAdminName}</div>
                    )}

                    <button className="settings-btn" type="button" onClick={onLogout}>
                        <FontAwesomeIcon icon={faRightFromBracket} />
                        Logout
                    </button>
                </div>
            )}
        </div>
    );
}

export default ProfileMenu;
