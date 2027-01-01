import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiUrl } from '../../../utils/api.js';
import { fetchCachedJson, getCachedJson } from '../../../utils/apiCache.js';
import { createCoalescedTask, useLiveUpdates } from '../../../utils/liveUpdates.js';
import {
    buildActivityNavigation,
    buildPendingActionNavigation,
} from '../../../utils/notificationNavigation.js';
import {
    filterVisibleActivities,
    getTodayLocalKey,
    resolveVisiblePendingActions,
    subscribeNotificationStateChanged,
} from '../../../utils/notificationState.js';

function mapSummaryToNotifications(userId, data, todayKey) {
    const rawActions = Array.isArray(data?.pendingActions) ? data.pendingActions : [];
    const rawActivities = Array.isArray(data?.recentActivities) ? data.recentActivities : [];

    const visibleActions = resolveVisiblePendingActions(userId, rawActions, todayKey);
    const visibleActivities = filterVisibleActivities(userId, rawActivities);
    const totalPending = visibleActions.reduce((sum, item) => sum + Number(item.count || 0), 0);

    const items = [
        ...visibleActions.map((action) => {
            const nav = buildPendingActionNavigation(action);
            return {
                id: `action-${action.id}`,
                isPendingAction: true,
                actionData: action,
                isReminder: Boolean(action.isReminder),
                title: action.title,
                description: action.description,
                time: action.isReminder ? 'Reminder • Unresolved' : 'Action needed',
                path: nav.path,
                state: nav.state,
            };
        }),
        ...visibleActivities.slice(0, 5).map((activity) => {
            const nav = buildActivityNavigation(activity);
            return {
                id: activity.id,
                isPendingAction: false,
                isReminder: false,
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

    const [summaryData, setSummaryData] = useState(() => initialCached);
    const [stateVersion, setStateVersion] = useState(0);
    const [todayKey, setTodayKey] = useState(() => getTodayLocalKey());

    const loadNotifications = useMemo(
        () =>
            createCoalescedTask(async ({ force = false } = {}) => {
                const activeUserId = userRef.current?.id;
                if (!activeUserId) {
                    setSummaryData(null);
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
                    setSummaryData(data);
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

    useEffect(() => {
        const unsubscribe = subscribeNotificationStateChanged(() => {
            setStateVersion((v) => v + 1);
        });
        const refreshDay = () => {
            const next = getTodayLocalKey();
            setTodayKey((prev) => (prev === next ? prev : next));
        };
        const dayTimer = setInterval(refreshDay, 60_000);
        window.addEventListener('focus', refreshDay);
        return () => {
            unsubscribe();
            clearInterval(dayTimer);
            window.removeEventListener('focus', refreshDay);
        };
    }, []);

    const { totalPending, items } = useMemo(
        () => mapSummaryToNotifications(user?.id, summaryData, todayKey),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [user?.id, summaryData, todayKey, stateVersion]
    );

    return { notifications: items, pendingCount: totalPending };
}
