import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiUrl } from '../../../utils/api.js';
import { deleteCookie, getCurrentUser, setCookie } from '../../../utils/cookiesUtils.js';
import {
    createCoalescedTask,
    subscribeAuthUserUpdated,
    useLiveUpdates,
} from '../../../utils/liveUpdates.js';

function haveUserFieldsChanged(prevUser, nextUser) {
    if (!prevUser || !nextUser) return true;
    const keys = ['fullname', 'email', 'role', 'organization', 'status', 'auto_logout', 'login_alerts'];
    return keys.some((key) => prevUser[key] !== nextUser[key]);
}

/**
 * Keeps the signed-in admin profile cookie synced with live backend updates.
 */
export function useActiveUserSync() {
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
    const currentUserRef = useRef(currentUser);
    currentUserRef.current = currentUser;

    useEffect(() => {
        return subscribeAuthUserUpdated((updatedUser) => {
            setCurrentUser(updatedUser || getCurrentUser());
        });
    }, []);

    const syncCurrentUserFromServer = useMemo(
        () =>
            createCoalescedTask(async () => {
                const activeUser = currentUserRef.current;
                if (!activeUser?.id) return;

                try {
                    const response = await fetch(
                        apiUrl(`/api/auth/settings?userId=${activeUser.id}`),
                        { credentials: 'include' }
                    );

                    if (response.status === 404) {
                        deleteCookie('user');
                        navigate('/', { replace: true });
                        return;
                    }

                    const data = await response.json();
                    if (!response.ok || !data.user) {
                        return;
                    }

                    if (data.user.status && String(data.user.status).toLowerCase() !== 'active') {
                        deleteCookie('user');
                        navigate('/', { replace: true });
                        return;
                    }

                    const mergedUser = { ...activeUser, ...data.user };
                    if (haveUserFieldsChanged(activeUser, mergedUser)) {
                        setCookie('user', mergedUser, 1);
                        setCurrentUser(mergedUser);
                    }
                } catch (error) {
                    console.error('Failed to sync active user profile:', error);
                }
            }),
        [navigate]
    );

    const handleLiveUserUpdate = useCallback(
        (payload) => {
            const activeUserId = currentUserRef.current?.id;
            if (!activeUserId) return;

            const targetId = payload?.entityId || payload?.userId;
            if (payload?.topic !== '*' && targetId && Number(targetId) !== Number(activeUserId)) {
                return;
            }

            void syncCurrentUserFromServer();
        },
        [syncCurrentUserFromServer]
    );

    useLiveUpdates(['users', 'settings'], handleLiveUserUpdate);

    return currentUser;
}
