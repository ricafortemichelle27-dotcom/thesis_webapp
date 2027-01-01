import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useMatch } from "react-router-dom";
import { fetchKioskEventById, fetchKioskEvents, normalizeKioskEvent } from "../../utils/api.js";
import { resolveBackgroundAttendanceMode } from "../../utils/eventSchedule.js";
import {
  cancelKioskAttendanceScan,
  startKioskAttendanceScan,
  subscribeKioskSession,
} from "../../utils/kioskScannerApi.js";
import { useCoalescedTask, useLiveUpdates } from "../../utils/liveUpdates.js";
import { isAlwaysOpenTestEvent } from "../../utils/testingEvent.js";

const TOAST_DURATION_MS = 4000;
const RESTART_COOLDOWN_MS = 1600;
const RETRY_BACKOFF_MS = 4000;
const CLOCK_TICK_MS = 10_000;

function getLocalDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function selectActiveEvent(events, now) {
  const today = getLocalDateString();
  const candidates = (Array.isArray(events) ? events : []).filter(
    (event) => event?.id && event.published !== false && event.status !== "draft"
  );

  const todaysEvents = candidates.filter(
    (event) => (event.date || event.eventDate) === today || isAlwaysOpenTestEvent(event)
  );

  const sortedTodaysEvents = [
    ...todaysEvents.filter((event) => !isAlwaysOpenTestEvent(event)),
    ...todaysEvents.filter((event) => isAlwaysOpenTestEvent(event)),
  ];

  const activeWindowMatch = sortedTodaysEvents.find((event) =>
    Boolean(resolveBackgroundAttendanceMode(event, now))
  );
  if (activeWindowMatch) return activeWindowMatch;

  if (sortedTodaysEvents.length > 0) return sortedTodaysEvents[0];

  const sortedCandidates = [
    ...candidates.filter((event) => !isAlwaysOpenTestEvent(event)),
    ...candidates.filter((event) => isAlwaysOpenTestEvent(event)),
  ];

  return (
    sortedCandidates.find((event) => Boolean(resolveBackgroundAttendanceMode(event, now))) ||
    null
  );
}

function mapAttendanceToast(session) {
  const attendance = session?.attendance || {};
  const studentName = attendance.studentName || "";
  const participantId = attendance.participantId || "";
  const direction = attendance.direction === "out" ? "out" : "in";
  const alreadyCompleted = Boolean(attendance.alreadyCompleted);
  const attendanceStatus = attendance.attendanceStatus || "On Time";

  if (alreadyCompleted && direction === "in") {
    return {
      variant: "already",
      title: "Already Logged In",
      studentName,
      subtitle: session?.message || `${studentName || "Student"} has already logged in.`,
      durationMs: TOAST_DURATION_MS,
    };
  }

  if (alreadyCompleted && direction === "out") {
    return {
      variant: "already",
      title: "Already Timed Out",
      studentName,
      subtitle: session?.message || `${studentName || "Student"} has already timed out.`,
      durationMs: TOAST_DURATION_MS,
    };
  }

  if (direction === "out") {
    return {
      variant: "check-out",
      title: "Time OUT Approved",
      studentName,
      subtitle: participantId ? `${participantId} • Time OUT Recorded` : "Time OUT Recorded",
      durationMs: TOAST_DURATION_MS,
    };
  }

  return {
    variant: "check-in",
    title: attendanceStatus === "Late" ? "Attendance Approved (Late)" : "Attendance Approved",
    studentName,
    subtitle: participantId ? `${participantId} • Time IN Recorded` : "Time IN Recorded",
    durationMs: TOAST_DURATION_MS,
  };
}

/**
 * Keeps fingerprint attendance listening continuously in the background while the
 * kiosk showcases events, pausing automatically during registration or manual scans.
 */
export function useBackgroundAttendance() {
  const location = useLocation();
  const eventDetailMatch = useMatch("/events/:eventId");
  const eventAccessMatch = useMatch("/events/:eventId/access");
  const manualScanMatch = useMatch("/events/:eventId/scan");

  const paused =
    location.pathname === "/registration" ||
    location.pathname === "/fingerprint-scan" ||
    Boolean(manualScanMatch);

  const routeEventId =
    eventDetailMatch?.params?.eventId || eventAccessMatch?.params?.eventId || null;

  const [now, setNow] = useState(() => Date.now());
  const [eventsList, setEventsList] = useState([]);
  const [routeEvent, setRouteEvent] = useState(null);
  const [toast, setToast] = useState(null);

  const toastSeqRef = useRef(0);
  const isMountedRef = useRef(true);
  const activeSessionIdRef = useRef(null);
  const unsubscribeRef = useRef(null);
  const restartTimerRef = useRef(null);
  const eventsRetryTimerRef = useRef(null);

  const pushToast = useCallback((payload) => {
    toastSeqRef.current += 1;
    setToast({
      id: toastSeqRef.current,
      durationMs: TOAST_DURATION_MS,
      ...payload,
    });
  }, []);

  const dismissToast = useCallback((id) => {
    setToast((current) => (current?.id === id ? null : current));
  }, []);

  useEffect(() => {
    return () => {
      if (eventsRetryTimerRef.current) {
        window.clearTimeout(eventsRetryTimerRef.current);
        eventsRetryTimerRef.current = null;
      }
    };
  }, []);

  const loadEventsList = useCoalescedTask(async (signal) => {
    try {
      const fetched = await fetchKioskEvents(signal);
      if (eventsRetryTimerRef.current) {
        window.clearTimeout(eventsRetryTimerRef.current);
        eventsRetryTimerRef.current = null;
      }
      setEventsList(fetched);
    } catch (error) {
      if (error?.name !== "AbortError") {
        // Keep previously loaded events while offline and retry shortly.
        if (!eventsRetryTimerRef.current) {
          eventsRetryTimerRef.current = window.setTimeout(() => {
            eventsRetryTimerRef.current = null;
            void loadEventsList();
          }, 2500);
        }
      }
    }
  });

  const loadRouteEvent = useCoalescedTask(async (signal) => {
    if (!routeEventId) {
      setRouteEvent(null);
      return;
    }
    try {
      const fetched = await fetchKioskEventById(routeEventId, signal);
      if (fetched) setRouteEvent(fetched);
    } catch (error) {
      if (error?.name !== "AbortError") {
        setRouteEvent((current) =>
          current && String(current.id) === String(routeEventId) ? current : null
        );
      }
    }
  });

  useEffect(() => {
    void loadEventsList();
  }, [loadEventsList]);

  useEffect(() => {
    if (!routeEventId) {
      setRouteEvent(null);
      return;
    }
    if (
      location.state?.event &&
      String(location.state.event.id) === String(routeEventId)
    ) {
      setRouteEvent(normalizeKioskEvent(location.state.event));
    }
    void loadRouteEvent();
  }, [routeEventId, location.state, loadRouteEvent]);

  const handleEventsLiveUpdate = useCallback(() => {
    void loadEventsList();
    if (routeEventId) {
      void loadRouteEvent();
    }
  }, [loadEventsList, loadRouteEvent, routeEventId]);

  useLiveUpdates(["events"], handleEventsLiveUpdate);

  useEffect(() => {
    const clock = window.setInterval(() => {
      setNow(Date.now());
    }, CLOCK_TICK_MS);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const syncTimer = window.setInterval(() => {
      void loadEventsList();
      if (routeEventId) {
        void loadRouteEvent();
      }
    }, 30_000);
    return () => window.clearInterval(syncTimer);
  }, [loadEventsList, loadRouteEvent, routeEventId]);

  const activeEvent = routeEventId
    ? routeEvent ||
      eventsList.find((item) => String(item.id) === String(routeEventId)) ||
      null
    : selectActiveEvent(eventsList, now);

  const activeEventId = activeEvent?.id ? Number(activeEvent.id) : null;
  const attendanceMode = activeEvent
    ? resolveBackgroundAttendanceMode(activeEvent, now)
    : null;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (paused || !activeEventId || !attendanceMode) {
      return undefined;
    }

    let effectCancelled = false;

    const clearPending = () => {
      if (restartTimerRef.current) {
        window.clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
    };

    const cleanupSession = (shouldCancelRemote) => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      const sessionId = activeSessionIdRef.current;
      activeSessionIdRef.current = null;
      if (shouldCancelRemote && sessionId) {
        cancelKioskAttendanceScan(sessionId).catch(() => {});
      }
    };

    const scheduleRestart = (delayMs) => {
      clearPending();
      if (effectCancelled || !isMountedRef.current) return;
      restartTimerRef.current = window.setTimeout(() => {
        if (!effectCancelled && isMountedRef.current) {
          void startLoop();
        }
      }, delayMs);
    };

    const startLoop = async () => {
      if (effectCancelled || !isMountedRef.current) return;
      cleanupSession(false);

      let created;
      try {
        created = await startKioskAttendanceScan(activeEventId, attendanceMode, {
          background: true,
        });
      } catch {
        scheduleRestart(RETRY_BACKOFF_MS);
        return;
      }

      if (effectCancelled || !isMountedRef.current) {
        if (created?.id) {
          cancelKioskAttendanceScan(created.id).catch(() => {});
        }
        return;
      }

      activeSessionIdRef.current = created.id;

      const handleUpdate = (session) => {
        if (
          effectCancelled ||
          !isMountedRef.current ||
          activeSessionIdRef.current !== created.id
        ) {
          return;
        }

        if (session.status === "complete") {
          cleanupSession(false);
          pushToast(mapAttendanceToast(session));
          scheduleRestart(RESTART_COOLDOWN_MS);
          return;
        }

        if (session.status === "failed") {
          cleanupSession(false);
          if (session.errorCode === "NOT_RECOGNIZED") {
            pushToast({
              variant: "error",
              title: "Attendance Declined",
              studentName: "",
              subtitle: "Fingerprint not recognized. Please register first.",
              durationMs: TOAST_DURATION_MS,
            });
            scheduleRestart(RESTART_COOLDOWN_MS);
            return;
          }
          if (session.errorCode === "NOT_ELIGIBLE") {
            pushToast({
              variant: "error",
              title: "Attendance Declined",
              studentName: "",
              subtitle: session.error || session.message || "Student is not eligible for this event.",
              durationMs: TOAST_DURATION_MS,
            });
            scheduleRestart(RESTART_COOLDOWN_MS);
            return;
          }
          scheduleRestart(RETRY_BACKOFF_MS);
          return;
        }

        if (session.status === "cancelled") {
          cleanupSession(false);
          scheduleRestart(RETRY_BACKOFF_MS);
        }
      };

      handleUpdate(created);

      if (
        created.status !== "complete" &&
        created.status !== "failed" &&
        created.status !== "cancelled"
      ) {
        unsubscribeRef.current = subscribeKioskSession("attendance", created.id, {
          onUpdate: handleUpdate,
          onError: () => {
            if (
              effectCancelled ||
              !isMountedRef.current ||
              activeSessionIdRef.current !== created.id
            ) {
              return;
            }
            cleanupSession(false);
            scheduleRestart(RETRY_BACKOFF_MS);
          },
        });
      }
    };

    void startLoop();

    return () => {
      effectCancelled = true;
      clearPending();
      cleanupSession(true);
    };
  }, [paused, activeEventId, attendanceMode, pushToast]);

  return {
    toast,
    dismissToast,
  };
}
