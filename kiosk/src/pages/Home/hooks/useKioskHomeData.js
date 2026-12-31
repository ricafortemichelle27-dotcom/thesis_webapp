import { useCallback, useEffect, useRef, useState } from "react";
import { fetchKioskEvents } from "../../../utils/api.js";
import { computeEventScheduleState } from "../../../utils/eventSchedule.js";
import { useCoalescedTask, useLiveUpdates } from "../../../utils/liveUpdates.js";
import { isAlwaysOpenTestEvent } from "../../../utils/testingEvent.js";
import { getLocalDate, isPublished } from "../utils/homeMappers.js";

function sortEventsChronologically(events) {
  return [...events].sort((a, b) => {
    const dateA = String(a.date || a.eventDate || "");
    const dateB = String(b.date || b.eventDate || "");
    if (dateA !== dateB) return dateA.localeCompare(dateB);

    const testA = isAlwaysOpenTestEvent(a) ? 1 : 0;
    const testB = isAlwaysOpenTestEvent(b) ? 1 : 0;
    if (testA !== testB) return testA - testB;

    const timeA = String(a.startTime || "");
    const timeB = String(b.startTime || "");
    return timeA.localeCompare(timeB);
  });
}

/**
 * Loads approved kiosk events and splits them into the live "Happening Now"
 * spotlight and the slidable events shelf.
 */
export function useKioskHomeData() {
  const [todayDate, setTodayDate] = useState(getLocalDate);
  const [now, setNow] = useState(() => Date.now());
  const [publishedEvents, setPublishedEvents] = useState([]);
  const retryTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, []);

  const loadKioskHomeData = useCoalescedTask(async (signal) => {
    try {
      const events = await fetchKioskEvents(signal);
      if (retryTimerRef.current) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      setPublishedEvents(events);
    } catch (error) {
      if (error.name !== "AbortError") {
        setPublishedEvents((prev) => (prev.length > 0 ? prev : []));
        if (!retryTimerRef.current) {
          retryTimerRef.current = window.setTimeout(() => {
            retryTimerRef.current = null;
            void loadKioskHomeData();
          }, 2000);
        }
      }
    }
  });

  useEffect(() => {
    void loadKioskHomeData();
  }, [loadKioskHomeData]);

  const handleLiveEventsUpdate = useCallback(() => {
    void loadKioskHomeData();
  }, [loadKioskHomeData]);

  useLiveUpdates(["events"], handleLiveEventsUpdate);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTodayDate(getLocalDate());
      setNow(Date.now());
      void loadKioskHomeData();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [loadKioskHomeData]);

  const validEvents = sortEventsChronologically(
    publishedEvents.filter(
      (event) => event?.id && event.temporary !== true && isPublished(event)
    )
  );

  const realEvents = validEvents.filter((event) => !isAlwaysOpenTestEvent(event));
  const testEvents = validEvents.filter((event) => isAlwaysOpenTestEvent(event));

  const liveRealEvent = realEvents.find((event) => {
    const schedule = computeEventScheduleState(event, now);
    return (
      schedule.validSchedule &&
      now >= schedule.attendanceStart &&
      now <= schedule.eventEnd
    );
  });

  const happeningNowEvent = liveRealEvent || testEvents[0] || null;

  const otherEvents = happeningNowEvent
    ? validEvents.filter((event) => Number(event.id) !== Number(happeningNowEvent.id))
    : validEvents;

  const slidableEvents =
    otherEvents.length > 0
      ? otherEvents
      : happeningNowEvent
        ? [happeningNowEvent]
        : [];

  return {
    happeningNowEvent,
    slidableEvents,
    todayDate,
  };
}
