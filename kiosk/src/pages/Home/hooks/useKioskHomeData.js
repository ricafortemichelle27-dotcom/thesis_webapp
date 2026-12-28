import { useCallback, useEffect, useRef, useState } from "react";
import { fetchKioskEvents } from "../../../utils/api.js";
import { useCoalescedTask, useLiveUpdates } from "../../../utils/liveUpdates.js";
import {
  deriveHighlightsFromEvents,
  deriveUpdatesFromEvents,
  getLocalDate,
  isPublished,
} from "../utils/homeMappers.js";

/**
 * Loads kiosk home events, derives highlights/updates, and drives slideshow rotation.
 */
export function useKioskHomeData() {
  const [activeHighlight, setActiveHighlight] = useState(0);
  const [todayDate, setTodayDate] = useState(getLocalDate);
  const videoRef = useRef(null);

  const [publishedEvents, setPublishedEvents] = useState([]);
  const [campusHighlights, setCampusHighlights] = useState([]);
  const [schoolUpdates, setSchoolUpdates] = useState([]);

  const loadKioskHomeData = useCoalescedTask(async (signal) => {
    try {
      const events = await fetchKioskEvents(signal);
      setPublishedEvents(events);
      setCampusHighlights(deriveHighlightsFromEvents(events));
      setSchoolUpdates(deriveUpdatesFromEvents(events));
    } catch (error) {
      if (error.name !== "AbortError") {
        setPublishedEvents((prev) => (prev.length > 0 ? prev : []));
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

  const todaysEvents = publishedEvents.filter((event) => {
    if (!event?.id || event.temporary === true) return false;
    const eventDate = event.date || event.eventDate;
    return eventDate === todayDate && isPublished(event);
  });

  const visibleHighlights = campusHighlights.filter(
    (highlight) =>
      isPublished(highlight) &&
      ["image", "video"].includes(highlight.type) &&
      Boolean(highlight.mediaUrl)
  );

  const visibleUpdates = schoolUpdates.filter(
    (update) => isPublished(update) && Boolean(update.title || update.message)
  );

  const safeHighlightIndex =
    visibleHighlights.length > 0 ? activeHighlight % visibleHighlights.length : 0;
  const currentHighlight = visibleHighlights[safeHighlightIndex] || null;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTodayDate(getLocalDate());
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (
      visibleHighlights.length <= 1 ||
      !currentHighlight ||
      currentHighlight.type === "video"
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setActiveHighlight((index) => (index + 1) % visibleHighlights.length);
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [safeHighlightIndex, currentHighlight, visibleHighlights.length]);

  useEffect(() => {
    if (currentHighlight?.type !== "video") return;
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    video.play().catch(() => {});
  }, [currentHighlight]);

  const showPreviousHighlight = () => {
    if (visibleHighlights.length <= 1) return;
    setActiveHighlight(
      (index) => (index - 1 + visibleHighlights.length) % visibleHighlights.length
    );
  };

  const showNextHighlight = () => {
    if (visibleHighlights.length <= 1) return;
    setActiveHighlight((index) => (index + 1) % visibleHighlights.length);
  };

  return {
    todaysEvents,
    visibleHighlights,
    visibleUpdates,
    safeHighlightIndex,
    currentHighlight,
    videoRef,
    setActiveHighlight,
    showPreviousHighlight,
    showNextHighlight,
  };
}
