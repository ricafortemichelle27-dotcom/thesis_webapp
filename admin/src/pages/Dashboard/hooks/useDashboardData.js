import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  faCalendarDays,
  faUsers,
  faUserShield,
} from "@fortawesome/free-solid-svg-icons";
import { getCurrentUser } from "../../../utils/cookiesUtils.js";
import { apiUrl } from "../../../utils/api.js";
import { fetchCachedJson, getCachedJson } from "../../../utils/apiCache.js";
import {
  createCoalescedTask,
  subscribeAuthUserUpdated,
  useLiveUpdates,
} from "../../../utils/liveUpdates.js";
import {
  deriveDashboardSchedule,
  mapDashboardEvent,
  mapRecentActivity,
  resolvePendingActionIcon,
} from "../utils/dashboardMappers.js";
import {
  dismissPendingAction,
  getTodayLocalKey,
  resolveVisiblePendingActions,
  subscribeNotificationStateChanged,
} from "../../../utils/notificationState.js";

/**
 * Fetches dashboard summary metrics, events, pending actions, and live SSE updates.
 */
export function useDashboardData() {
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const initialUserId = currentUser?.id;
  const initialQuery = initialUserId ? `?requested_by_user_id=${initialUserId}` : "";
  const initialSummary = getCachedJson(apiUrl(`/api/events/dashboard-summary${initialQuery}`));
  const initialIsSystemAdmin =
    currentUser?.role === "system_admin" ||
    currentUser?.role === "system-admin" ||
    currentUser?.role === "System Admin";

  const initialCachedTerm = getCachedJson(apiUrl("/api/academic-term"));
  const [academicTerm, setAcademicTerm] = useState(
    () => initialCachedTerm?.term || null
  );

  const [events, setEvents] = useState(() => {
    const cached = getCachedJson(apiUrl("/api/events"));
    const backendEvents = Array.isArray(cached?.events) ? cached.events : [];
    return backendEvents.map(mapDashboardEvent);
  });
  const [eventsError, setEventsError] = useState("");
  const [dashboardSummary, setDashboardSummary] = useState(() => ({
    pendingRegistrations: Number(initialSummary?.summary?.pendingRegistrations || 0),
    studentsRegisteredToday: Number(initialSummary?.summary?.studentsRegisteredToday || 0),
    totalStudents: Number(initialSummary?.summary?.totalStudents || 0),
    activeEventAdminsCount: Number(initialSummary?.summary?.activeEventAdminsCount || 0),
  }));
  const [recentActivities, setRecentActivities] = useState(() =>
    Array.isArray(initialSummary?.recentActivities)
      ? initialSummary.recentActivities.map(mapRecentActivity)
      : []
  );
  const [rawPendingActions, setRawPendingActions] = useState(() =>
    Array.isArray(initialSummary?.pendingActions)
      ? initialSummary.pendingActions.filter(
          (action) => initialIsSystemAdmin || action.id !== "pending-students"
        )
      : []
  );
  const [notificationStateVersion, setNotificationStateVersion] = useState(0);
  const [todayKey, setTodayKey] = useState(() => getTodayLocalKey());

  const isSystemAdmin =
    currentUser?.role === "system_admin" ||
    currentUser?.role === "system-admin" ||
    currentUser?.role === "System Admin";
  const isEventAdmin =
    currentUser?.role === "event_admin" ||
    currentUser?.role === "event-admin" ||
    currentUser?.role === "Event Admin";
  const displayName = currentUser?.fullname || currentUser?.name || currentUser?.fullName || "";

  const currentUserIdRef = useRef(currentUser?.id);
  currentUserIdRef.current = currentUser?.id;
  const isSystemAdminRef = useRef(isSystemAdmin);
  isSystemAdminRef.current = isSystemAdmin;

  useEffect(() => {
    return subscribeAuthUserUpdated((nextUser) => {
      setCurrentUser(nextUser || getCurrentUser());
    });
  }, []);

  const loadDashboardData = useMemo(
    () =>
      createCoalescedTask(async ({ silent = false } = {}) => {
        try {
          if (!silent) {
            setEventsError("");
          }
          const userId = currentUserIdRef.current;
          const query = userId ? `?requested_by_user_id=${userId}` : "";
          const [eventsData, summaryResult, termResult] = await Promise.all([
            fetchCachedJson(apiUrl("/api/events"), {
              topics: ["events", "students", "attendance", "certificates", "users"],
              force: silent,
            }),
            fetchCachedJson(apiUrl(`/api/events/dashboard-summary${query}`), {
              topics: ["events", "students", "attendance", "certificates", "users"],
              force: silent,
            }).catch(() => null),
            fetchCachedJson(apiUrl("/api/academic-term"), {
              topics: ["academic-term"],
              force: silent,
            }).catch(() => null),
          ]);

          setEventsError("");
          const backendEvents = Array.isArray(eventsData.events) ? eventsData.events : [];
          setEvents(backendEvents.map(mapDashboardEvent));

          if (termResult && "term" in termResult) {
            setAcademicTerm(termResult.term || null);
          }

          if (summaryResult) {
            setDashboardSummary({
              pendingRegistrations: Number(summaryResult.summary?.pendingRegistrations || 0),
              studentsRegisteredToday: Number(summaryResult.summary?.studentsRegisteredToday || 0),
              totalStudents: Number(summaryResult.summary?.totalStudents || 0),
              activeEventAdminsCount: Number(summaryResult.summary?.activeEventAdminsCount || 0),
            });

            const rawActivities = Array.isArray(summaryResult.recentActivities)
              ? summaryResult.recentActivities
              : [];
            setRecentActivities(rawActivities.map(mapRecentActivity));

            const rawActions = Array.isArray(summaryResult.pendingActions)
              ? summaryResult.pendingActions
              : [];
            setRawPendingActions(
              rawActions.filter(
                (action) => isSystemAdminRef.current || action.id !== "pending-students"
              )
            );
          }
        } catch (error) {
          if (!silent) {
            setEvents([]);
            setEventsError(error.message || "Unable to load events right now.");
          }
        }
      }),
    []
  );

  useEffect(() => {
    void loadDashboardData({ silent: false });
  }, [loadDashboardData, currentUser?.id, isSystemAdmin]);

  const handleDashboardLiveUpdate = useCallback(() => {
    void loadDashboardData({ silent: true });
  }, [loadDashboardData]);

  useLiveUpdates(
    ["events", "students", "attendance", "certificates", "users", "academic-term"],
    handleDashboardLiveUpdate
  );

  useEffect(() => {
    const unsubscribe = subscribeNotificationStateChanged(() => {
      setNotificationStateVersion((v) => v + 1);
    });
    const refreshDay = () => {
      const next = getTodayLocalKey();
      setTodayKey((prev) => (prev === next ? prev : next));
    };
    const dayTimer = setInterval(refreshDay, 60_000);
    window.addEventListener("focus", refreshDay);
    return () => {
      unsubscribe();
      clearInterval(dayTimer);
      window.removeEventListener("focus", refreshDay);
    };
  }, []);

  const pendingActions = useMemo(
    () =>
      resolveVisiblePendingActions(currentUser?.id, rawPendingActions, todayKey).map(
        (action) => ({
          ...action,
          icon: resolvePendingActionIcon(action.id),
        })
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentUser?.id, rawPendingActions, todayKey, notificationStateVersion]
  );

  const handleDismissPendingAction = useCallback(
    (action) => {
      dismissPendingAction(currentUser?.id, action, todayKey);
    },
    [currentUser?.id, todayKey]
  );

  const today = new Date();
  const schedule = useMemo(
    () => deriveDashboardSchedule(events, isEventAdmin, currentUser?.id, today, academicTerm),
    // Recompute schedule only when loaded events, active term, or active user role/id changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, isEventAdmin, currentUser?.id, academicTerm]
  );

  const activeEventAdmins = isSystemAdmin
    ? dashboardSummary.activeEventAdminsCount
    : 0;

  const summaryCards = [
    { label: "Total Events", value: schedule.totalEvents, icon: faCalendarDays },
    ...(isSystemAdmin ? [{ label: "Total Registrations", value: dashboardSummary.totalStudents, icon: faUsers }] : []),
    ...(isSystemAdmin ? [{ label: "Active Event Admins", value: activeEventAdmins, icon: faUserShield }] : []),
  ];

  return {
    today,
    displayName,
    isSystemAdmin,
    eventsError,
    summaryCards,
    pendingRegistrations: dashboardSummary.pendingRegistrations,
    studentsRegisteredToday: dashboardSummary.studentsRegisteredToday,
    recentActivities,
    pendingActions,
    handleDismissPendingAction,
    upcomingEvents: schedule.upcomingEvents,
    eventHistory: schedule.eventHistory,
    currentEvent: schedule.currentEvent,
    academicTerm,
  };
}
