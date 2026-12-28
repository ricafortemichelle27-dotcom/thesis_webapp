import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiUrl } from '../../../utils/api.js';
import { createCoalescedTask, useLiveUpdates } from '../../../utils/liveUpdates.js';

/** Load pending action counts and recent notifications for the header dropdown, with SSE live sync. */
export function useHeaderNotifications(user) {
    const userRef = useRef(user);
    userRef.current = user;

    const [notifications, setNotifications] = useState([]);
    const [pendingCount, setPendingCount] = useState(0);

    const loadNotifications = useMemo(
        () =>
            createCoalescedTask(async () => {
                const activeUserId = userRef.current?.id;
                if (!activeUserId) {
                    setPendingCount(0);
                    setNotifications([]);
                    return;
                }

                try {
                    const response = await fetch(
                        apiUrl(`/api/events/dashboard-summary?requested_by_user_id=${activeUserId}`)
                    );
                    const data = await response.json();

                    if (!response.ok) {
                        return;
                    }

                    const actions = Array.isArray(data.pendingActions) ? data.pendingActions : [];
                    const activities = Array.isArray(data.recentActivities)
                        ? data.recentActivities
                        : [];
                    const totalPending = actions.reduce(
                        (sum, item) => sum + Number(item.count || 0),
                        0
                    );

                    setPendingCount(totalPending);
                    setNotifications([
                        ...actions.map((action) => ({
                            id: `action-${action.id}`,
                            title: action.title,
                            description: action.description,
                            time: 'Action needed',
                            path:
                                action.id === 'pending-students'
                                    ? '/users'
                                    : action.id === 'missing-templates'
                                      ? '/certificate'
                                      : '/events',
                        })),
                        ...activities.slice(0, 5).map((activity) => ({
                            id: activity.id,
                            title: activity.action,
                            description: activity.target,
                            time: activity.time,
                            path: activity.id?.startsWith('cert-') ? '/certificate' : '/events',
                        })),
                    ]);
                } catch (error) {
                    console.error('Header notifications error:', error);
                }
            }),
        []
    );

    useEffect(() => {
        void loadNotifications();
    }, [loadNotifications, user?.id]);

    const handleLiveNotificationsUpdate = useCallback(() => {
        if (userRef.current?.id) {
            void loadNotifications();
        }
    }, [loadNotifications]);

    useLiveUpdates(
        ['events', 'students', 'attendance', 'certificates', 'users'],
        handleLiveNotificationsUpdate
    );

    return { notifications, pendingCount };
}
