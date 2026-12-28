import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { fetchKioskEventById, normalizeKioskEvent } from "../../../utils/api.js";
import { computeEventScheduleState } from "../../../utils/eventSchedule.js";
import { useCoalescedTask, useLiveUpdates } from "../../../utils/liveUpdates.js";

const ENABLE_EVENT_PREVIEW = false;

/**
 * Loads event access metadata, evaluates time windows via SSE, and provides navigation actions.
 */
export function useEventAccess() {
  const navigate = useNavigate();
  const location = useLocation();
  const { eventId } = useParams();

  const [event, setEvent] = useState(() =>
    location.state?.event ? normalizeKioskEvent(location.state.event) : null
  );
  const [now, setNow] = useState(() => Date.now());

  const loadEventAccess = useCoalescedTask(async (signal) => {
    if (!eventId) return;

    try {
      const fetchedEvent = await fetchKioskEventById(eventId, signal);
      if (fetchedEvent) setEvent(fetchedEvent);
    } catch (error) {
      if (error?.name === "AbortError") return;
      if (error?.status === 404) {
        navigate("/events", { replace: true });
      }
    }
  });

  useEffect(() => {
    void loadEventAccess();
  }, [loadEventAccess, eventId]);

  const handleEventAccessLiveUpdate = useCallback(
    (payload) => {
      if (!eventId) return;
      if (
        payload?.topic === "*" ||
        !payload?.entityId ||
        Number(payload.entityId) === Number(eventId)
      ) {
        void loadEventAccess();
      }
    },
    [eventId, loadEventAccess]
  );

  useLiveUpdates(["events"], handleEventAccessLiveUpdate);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const schedule = computeEventScheduleState(event, now, {
    enablePreview: ENABLE_EVENT_PREVIEW,
  });

  const eventName = event?.name || event?.title || "";
  const eventImage =
    event?.imageUrl ||
    event?.image ||
    event?.poster ||
    event?.posterUrl ||
    event?.thumbnail ||
    event?.thumbnailUrl ||
    "";
  const eventVenue = event?.venue || event?.location || event?.place || "";
  const eventDate = event?.date || event?.eventDate || "";
  const eventTime =
    event?.time ||
    (event?.startTime && event?.endTime
      ? `${event.startTime} - ${event.endTime}`
      : event?.startTime || "");

  const attendanceLabel = schedule.lateOpen ? "Late Attendance" : "Attendance In";
  const attendanceHint = schedule.regularOpen
    ? "Scan your fingerprint to check in"
    : schedule.lateOpen
      ? "Late check-in: scan your fingerprint"
      : "Attendance is currently unavailable";

  const goBack = () => navigate("/events");

  const handleAttendanceIn = () => {
    if (!schedule.attendanceOpen || !event || !eventId) return;
    navigate(`/events/${eventId}/scan`, {
      state: {
        event,
        attendanceMode: schedule.lateOpen ? "late-in" : "in",
        source: "event-access",
      },
    });
  };

  const handleAttendanceOut = () => {
    if (!schedule.checkoutOpen || !event || !eventId) return;
    navigate(`/events/${eventId}/scan`, {
      state: {
        event,
        attendanceMode: "out",
        source: "event-access",
      },
    });
  };

  const handleViewEvent = () => {
    if (!schedule.viewOpen || !eventId || !event) return;
    navigate(`/events/${eventId}`, {
      state: { event },
    });
  };

  return {
    event,
    eventName,
    eventImage,
    eventVenue,
    eventDate,
    eventTime,
    attendanceLabel,
    attendanceHint,
    validSchedule: schedule.validSchedule,
    attendanceOpen: schedule.attendanceOpen,
    checkoutOpen: schedule.checkoutOpen,
    viewOpen: schedule.viewOpen,
    goBack,
    handleAttendanceIn,
    handleAttendanceOut,
    handleViewEvent,
  };
}
