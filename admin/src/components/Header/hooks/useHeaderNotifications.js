import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiUrl } from '../../../utils/api.js';
import { fetchCachedJson, getCachedJson } from '../../../utils/apiCache.js';
import { createCoalescedTask, useLiveUpdates } from '../../../utils/liveUpdates.js';
import {
    buildActivityNavigation,
    buildPendingActionNavigation,
} from '../../../utils/notificationNavigation.js';

function mapSummaryToNotifications(data) {
    const actions = Array.isArray(data?.pendingActions) ? data.pendingActions : [];
    const activities = Array.isArray(data?.recentActivities) ? data.recentActivities : [];
    const totalPending = actions.reduce((sum, item) => sum + Number(item.count || 0), 0);
    const items = [
        ...actions.map((action) => {
            const nav = buildPendingActionNavigation(action);
            return {
                id: `action-${action.id}`,
                title: action.title,
                description: action.description,
                time: 'Action needed',
                path: nav.path,
                state: nav.state,
            };
        }),
        ...activities.slice(0, 5).map((activity) => {
            const nav = buildActivityNavigation(activity);
            return {
                id: activity.id,
                title: activity.action,
                description: activity.target,
                time: activity.time,
                path: nav.path,
                state: nav.state,
            };
        }),
    ];
    return { totalPending, items };
}

/** Load pending action counts and recent notifications for the header dropdown, with SSE live sync. */
export function useHeaderNotifications(user) {
    const userRef = useRef(user);
    userRef.current = user;

    const initialCached = user?.id
        ? getCachedJson(apiUrl(`/api/events/dashboard-summary?requested_by_user_id=${user.id}`))
        : null;
    const initialMapped = initialCached ? mapSummaryToNotifications(initialCached) : null;

    const [notifications, setNotifications] = useState(() => initialMapped?.items || []);
    const [pendingCount, setPendingCount] = useState(() => initialMapped?.totalPending || 0);

    const loadNotifications = useMemo(
        () =>
            createCoalescedTask(async ({ force = false } = {}) => {
                const activeUserId = userRef.current?.id;
                if (!activeUserId) {
                    setPendingCount(0);
                    setNotifications([]);
                    return;
                }

                try {
                    const data = await fetchCachedJson(
                        apiUrl(`/api/events/dashboard-summary?requested_by_user_id=${activeUserId}`),
                        {
                            topics: ['events', 'students', 'attendance', 'certificates', 'users'],
                            force,
                        }
                    );

                    const { totalPending, items } = mapSummaryToNotifications(data);
                    setPendingCount(totalPending);
                    setNotifications(items);
                } catch (error) {
                    console.error('Header notifications error:', error);
                }
            }),
        []
    );

    useEffect(() => {
        void loadNotifications({ force: false });
    }, [loadNotifications, user?.id]);

    const handleLiveNotificationsUpdate = useCallback(() => {
        if (userRef.current?.id) {
            void loadNotifications({ force: true });
        }
    }, [loadNotifications]);

    useLiveUpdates(
        ['events', 'students', 'attendance', 'certificates', 'users'],
        handleLiveNotificationsUpdate
    );

    return { notifications, pendingCount };
}
