import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { fetchKioskEventById, normalizeKioskEvent } from "../../../utils/api.js";
import {
  isPhotoboothAvailableNow,
  resolveBackgroundAttendanceMode,
} from "../../../utils/eventSchedule.js";
import { useCoalescedTask, useLiveUpdates } from "../../../utils/liveUpdates.js";
import {
  asArray,
  buildApprovedGallery,
  computeAttendanceWindows,
  firstAvailable,
} from "../utils/eventMediaHelpers.js";

/**
 * Loads event details, subscribes to live updates, and tracks attendance cutoff windows.
 */
export function useEventDetailsData() {
  const navigate = useNavigate();
  const location = useLocation();
  const { eventId } = useParams();

  const [event, setEvent] = useState(() =>
    location.state?.event ? normalizeKioskEvent(location.state.event) : null
  );
  const [now, setNow] = useState(Date.now);

  const loadEventDetails = useCoalescedTask(async (signal) => {
    if (!eventId) return;

    try {
      const fetchedEvent = await fetchKioskEventById(eventId, signal);
      if (fetchedEvent) setEvent(fetchedEvent);
    } catch (error) {
      if (error?.name === "AbortError") return;
      if (error?.status === 404) {
        navigate("/", { replace: true });
      }
    }
  });

  useEffect(() => {
    void loadEventDetails();
  }, [loadEventDetails, eventId]);

  useEffect(() => {
    if (!eventId) return undefined;
    const refresh = () => {
      void loadEventDetails();
    };
    const timer = window.setInterval(refresh, 15_000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [loadEventDetails, eventId]);

  const handleEventDetailsLiveUpdate = useCallback(
    (payload) => {
      if (!eventId) return;
      if (
        payload?.topic === "*" ||
        !payload?.entityId ||
        Number(payload.entityId) === Number(eventId)
      ) {
        void loadEventDetails();
      }
    },
    [eventId, loadEventDetails]
  );

  useLiveUpdates(["events"], handleEventDetailsLiveUpdate);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const title = firstAvailable(event?.name, event?.title) || "Event";
  const poster = firstAvailable(
    event?.imageUrl,
    event?.image,
    event?.posterUrl,
    event?.poster,
    event?.thumbnail,
    event?.thumbnailUrl
  );
  const speakers = asArray(event?.speakers);
  const program = asArray(event?.programFlow || event?.program || event?.schedule);
  const gallery = useMemo(
    () => buildApprovedGallery(event, eventId),
    [event, eventId]
  );

  const { lateAttendanceOpen, attendanceOutOpen } = computeAttendanceWindows(event, now);
  const attendancePhase = resolveBackgroundAttendanceMode(event, now);
  const photoboothOpen = isPhotoboothAvailableNow(event, now);

  return {
    eventId,
    event,
    title,
    poster,
    speakers,
    program,
    gallery,
    lateAttendanceOpen,
    attendanceOutOpen,
    attendancePhase,
    photoboothOpen,
  };
}
