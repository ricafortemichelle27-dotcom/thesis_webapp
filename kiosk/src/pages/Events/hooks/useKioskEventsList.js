import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchKioskEvents } from "../../../utils/api.js";
import { useCoalescedTask, useLiveUpdates } from "../../../utils/liveUpdates.js";
import {
  getLocalDate,
  matchesEventSearch,
  partitionKioskEvents,
} from "../utils/eventFilters.js";

/**
 * Loads approved kiosk events with live SSE synchronization and text filtering.
 */
export function useKioskEventsList() {
  const [searchValue, setSearchValue] = useState("");
  const [publishedEvents, setPublishedEvents] = useState([]);

  const loadKioskEvents = useCoalescedTask(async (signal) => {
    try {
      const events = await fetchKioskEvents(signal);
      setPublishedEvents(events);
    } catch (error) {
      if (error.name !== "AbortError") {
        setPublishedEvents((prev) => (prev.length > 0 ? prev : []));
      }
    }
  });

  useEffect(() => {
    void loadKioskEvents();
  }, [loadKioskEvents]);

  const handleLiveEventsUpdate = useCallback(() => {
    void loadKioskEvents();
  }, [loadKioskEvents]);

  useLiveUpdates(["events"], handleLiveEventsUpdate);

  const todayDate = getLocalDate();

  const { todaysEvents, upcomingEvents } = useMemo(
    () => partitionKioskEvents(publishedEvents, todayDate),
    [publishedEvents, todayDate]
  );

  const normalizedSearch = searchValue.trim().toLowerCase();

  const filteredTodaysEvents = todaysEvents.filter((event) =>
    matchesEventSearch(event, normalizedSearch)
  );
  const filteredUpcomingEvents = upcomingEvents.filter((event) =>
    matchesEventSearch(event, normalizedSearch)
  );

  const noSearchResults =
    Boolean(normalizedSearch) &&
    filteredTodaysEvents.length === 0 &&
    filteredUpcomingEvents.length === 0;

  return {
    searchValue,
    setSearchValue,
    normalizedSearch,
    filteredTodaysEvents,
    filteredUpcomingEvents,
    noSearchResults,
  };
}
