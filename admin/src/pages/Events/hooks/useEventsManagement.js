import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCurrentUser } from "../../../utils/cookiesUtils.js";
import { apiBaseUrl, apiUrl } from "../../../utils/api.js";
import {
  fetchCachedJson,
  getCachedJson,
  invalidateCacheTopics,
} from "../../../utils/apiCache.js";
import {
  createCoalescedTask,
  subscribeAuthUserUpdated,
  useLiveUpdates,
} from "../../../utils/liveUpdates.js";
import {
  belongsToEventAdmin,
  buildEligibilityPayload,
  formatDisplayDate,
  formatDisplayTime,
  formatTimeToSql,
  getTodayLocalDate,
  isCurrentApprovedEvent,
  isPastEvent,
  summarizeEligibility,
} from "../utils/eventPageUtils.js";

/**
 * Coordinates Events page data fetching, SSE live sync, modal state, and CRUD/review actions.
 */
export function useEventsManagement() {
  const [user, setUser] = useState(() => getCurrentUser());
  const userRole = user?.role;

  useEffect(() => {
    return subscribeAuthUserUpdated((nextUser) => {
      setUser(nextUser || getCurrentUser());
    });
  }, []);

  const isSystemAdmin =
    userRole === "system-admin" ||
    userRole === "system_admin";

  const isEventAdmin =
    userRole === "event-admin" ||
    userRole === "event_admin";

  const canAccess = isSystemAdmin || isEventAdmin;

  const [activeTab, setActiveTab] = useState(
    isSystemAdmin ? "pending" : "all"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [viewEvent, setViewEvent] = useState(null);
  const [events, setEvents] = useState(() => {
    const cached = getCachedJson(apiUrl("/api/events"));
    const rawEvents = Array.isArray(cached?.events) ? cached.events : [];
    return rawEvents.map((event) => {
      const eligibility = Array.isArray(event.eligibility) ? event.eligibility : [];
      const eligibilitySummary = summarizeEligibility(eligibility);
      return {
        ...event,
        id: event.id,
        eventAdminId: event.event_admin_id,
        name: event.event_name || event.name || "Untitled Event",
        isSeminar: Boolean(Number(event.is_seminar ?? event.isSeminar ?? 0)),
        admin: event.event_admin_name || event.admin || "Unknown Admin",
        department: eligibilitySummary.department,
        departmentAcronyms: eligibilitySummary.departmentAcronyms,
        majorProgram: eligibilitySummary.majorProgram,
        majorProgramList: eligibilitySummary.majorProgramList,
        yearLevel: eligibilitySummary.yearLevel,
        yearLevelList: eligibilitySummary.yearLevelList,
        eventDate: event.event_date || event.date || "",
        date: formatDisplayDate(event.event_date || event.date),
        location: event.location || event.event_location || "—",
        timeStart: event.time_start || event.timeIn || "",
        timeIn: formatDisplayTime(event.time_start || event.timeIn),
        timeEnd: event.time_end || event.timeOut || "",
        timeOut: formatDisplayTime(event.time_end || event.timeOut),
        letterOfApproval: event.letter_of_approval || event.letterOfApproval || "—",
        certificateTemplate: event.certificate_template || event.certificateTemplate || "—",
        status: event.status || event.event_status || "pending",
        decline_reason: event.decline_reason || null,
        eligibility,
      };
    });
  });
  const [isLoadingEvents, setIsLoadingEvents] = useState(
    () => getCachedJson(apiUrl("/api/events")) === null
  );
  const [eventsError, setEventsError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editingEvent, setEditingEvent] = useState(null);
  const [declineTargetEvent, setDeclineTargetEvent] = useState(null);
  const [declineReason, setDeclineReason] = useState("");
  const [declineError, setDeclineError] = useState("");
  const [today, setToday] = useState(() => getTodayLocalDate());

  useEffect(() => {
    const updateDay = () => setToday(getTodayLocalDate());
    const timer = setInterval(updateDay, 30000);
    window.addEventListener("focus", updateDay);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", updateDay);
    };
  }, []);

  const currentAdminName =
    user?.fullname ||
    user?.name ||
    user?.fullName ||
    "";

  const viewEventRef = useRef(viewEvent);
  viewEventRef.current = viewEvent;

  const syncOpenViewEvent = useMemo(
    () =>
      createCoalescedTask(async () => {
        const openId = viewEventRef.current?.id;
        if (!openId) return;

        try {
          const response = await fetch(apiUrl(`/api/events/${openId}`));
          if (response.status === 404) {
            setViewEvent(null);
            return;
          }
          const data = await response.json();
          if (response.ok && data.event) {
            setViewEvent(data.event);
          }
        } catch (error) {
          console.error("Failed to sync open event details:", error);
        }
      }),
    []
  );

  const fetchEvents = useMemo(
    () =>
      createCoalescedTask(async ({ silent = false, force = false } = {}) => {
        try {
          if (!silent && getCachedJson(apiUrl("/api/events")) === null) {
            setIsLoadingEvents(true);
            setEventsError("");
          }

          const data = await fetchCachedJson(apiUrl("/api/events"), {
            topics: ["events", "students", "attendance", "certificates", "users"],
            force: silent || force,
          });

          const rawEvents = Array.isArray(data.events) ? data.events : [];

          const normalizedEvents = await Promise.all(
            rawEvents.map(async (event) => {
              let eligibility = Array.isArray(event.eligibility) ? event.eligibility : null;
              if (eligibility === null) {
                const eligibilityData = await fetchCachedJson(
                  apiUrl(`/api/events/${event.id}/eligibility`),
                  { topics: ["events"], force: silent || force }
                );
                if (!Array.isArray(eligibilityData.eligibility)) {
                  throw new Error(eligibilityData.message || "Unable to load event eligibility.");
                }
                eligibility = eligibilityData.eligibility;
              }
              const eligibilitySummary = summarizeEligibility(eligibility);

              return {
                ...event,
                id: event.id,
                eventAdminId: event.event_admin_id,
                name: event.event_name || event.name || "Untitled Event",
                isSeminar: Boolean(Number(event.is_seminar ?? event.isSeminar ?? 0)),
                admin: event.event_admin_name || event.admin || "Unknown Admin",
                department: eligibilitySummary.department,
                departmentAcronyms: eligibilitySummary.departmentAcronyms,
                majorProgram: eligibilitySummary.majorProgram,
                majorProgramList: eligibilitySummary.majorProgramList,
                yearLevel: eligibilitySummary.yearLevel,
                yearLevelList: eligibilitySummary.yearLevelList,
                eventDate: event.event_date || event.date || "",
                date: formatDisplayDate(event.event_date || event.date),
                location: event.location || event.event_location || "—",
                timeStart: event.time_start || event.timeIn || "",
                timeIn: formatDisplayTime(event.time_start || event.timeIn),
                timeEnd: event.time_end || event.timeOut || "",
                timeOut: formatDisplayTime(event.time_end || event.timeOut),
                letterOfApproval:
                  event.letter_of_approval || event.letterOfApproval || "—",
                certificateTemplate:
                  event.certificate_template || event.certificateTemplate || "—",
                status: event.status || event.event_status || "pending",
                decline_reason: event.decline_reason || null,
                eligibility,
              };
            })
          );

          setEventsError("");
          setEvents(normalizedEvents);
          setDeclineTargetEvent((prev) => {
            if (!prev) return null;
            const match = normalizedEvents.find(
              (ev) => Number(ev.id) === Number(prev.id)
            );
            return match && match.status === "pending" ? match : null;
          });
        } catch (error) {
          if (!silent) {
            setEvents([]);
            setEventsError(error.message || "Unable to load events right now.");
          }
        } finally {
          if (!silent) {
            setIsLoadingEvents(false);
          }
        }
      }),
    []
  );

  useEffect(() => {
    if (canAccess) {
      void fetchEvents({ silent: false });
    }
  }, [canAccess, fetchEvents]);

  const handleEventsLiveUpdate = useCallback(
    (payload) => {
      if (!canAccess) return;
      void fetchEvents({ silent: true });
      if (
        viewEventRef.current?.id &&
        (payload?.topic === "events" || payload?.topic === "*")
      ) {
        void syncOpenViewEvent();
      }
    },
    [canAccess, fetchEvents, syncOpenViewEvent]
  );

  useLiveUpdates(
    ["events", "students", "attendance", "certificates", "users"],
    handleEventsLiveUpdate
  );

  const handleApprove = async (id) => {
    try {
      const response = await fetch(apiUrl(`/api/events/${id}/approve`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requested_by_user_id: user?.id }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to approve event.");
      }

      invalidateCacheTopics(["events"]);
      await fetchEvents({ force: true });
    } catch (error) {
      console.error(error);
      setEventsError(error.message || "Failed to approve event.");
    }
  };

  const handleDeclineClick = (event) => {
    setDeclineTargetEvent(event);
    setDeclineReason("");
    setDeclineError("");
  };

  const closeDeclineModal = () => {
    setDeclineTargetEvent(null);
    setDeclineReason("");
    setDeclineError("");
  };

  const handleDeclineSubmit = async () => {
    if (!declineTargetEvent) return;

    const trimmedReason = declineReason.trim();
    if (!trimmedReason) {
      setDeclineError("Please provide a reason before declining this event.");
      return;
    }

    try {
      const response = await fetch(
        apiUrl(`/api/events/${declineTargetEvent.id}/decline`),
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decline_reason: trimmedReason,
            requested_by_user_id: user?.id,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to decline event.");
      }

      closeDeclineModal();
      setEventsError("");
      invalidateCacheTopics(["events"]);
      await fetchEvents({ force: true });
    } catch (error) {
      console.error(error);
      setDeclineError(error.message || "Failed to decline event.");
    }
  };

  const handleDelete = async (id) => {
    try {
      const response = await fetch(apiUrl(`/api/events/${id}`), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requested_by_user_id: user?.id }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to delete event.");
      }

      invalidateCacheTopics(["events"]);
      await fetchEvents({ force: true });
    } catch (error) {
      console.error(error);
      setEventsError(error.message || "Failed to delete event.");
    }
  };

  const handleAddEvent = () => {
    setEditingEvent(null);
    setIsAddEventOpen(true);
  };

  const handleEditEvent = (event) => {
    setEditingEvent(event);
    setIsAddEventOpen(true);
  };

  const handleCreateEvent = async (eventData, existingEvent = null) => {
    const userId = user?.id;
    if (!userId) {
      throw new Error("Current user information is missing.");
    }

    const formData = new FormData();
    formData.append("event_name", eventData.eventName.trim());
    formData.append("is_seminar", eventData.isSeminar ? "1" : "0");
    formData.append("event_admin_id", String(userId));
    formData.append("requested_by_user_id", String(userId));
    formData.append("event_date", eventData.date);
    formData.append("location", eventData.location);
    formData.append("time_start", formatTimeToSql(eventData.time.starts));
    formData.append("time_end", formatTimeToSql(eventData.time.ends));
    formData.append(
      "eligibility",
      JSON.stringify(buildEligibilityPayload(eventData.eligibleParticipants))
    );
    formData.append("status", existingEvent?.status || "pending");
    formData.append("decline_reason", existingEvent?.decline_reason || "");

    if (eventData.letterOfApproval instanceof File) {
      formData.append("letter_of_approval", eventData.letterOfApproval);
    } else if (existingEvent?.letterOfApproval) {
      formData.append("letter_of_approval", existingEvent.letterOfApproval);
    }

    if (eventData.isSeminar) {
      if (eventData.certificateTemplate instanceof File) {
        formData.append("certificate_template", eventData.certificateTemplate);
      } else if (existingEvent?.certificateTemplate && existingEvent.certificateTemplate !== "—") {
        formData.append("certificate_template", existingEvent.certificateTemplate);
      }
    } else {
      formData.append("certificate_template", "");
    }

    const requestUrl = existingEvent
      ? apiUrl(`/api/events/${existingEvent.id}`)
      : apiUrl("/api/events");

    const response = await fetch(requestUrl, {
      method: existingEvent ? "PUT" : "POST",
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to save event.");
    }

    setEditingEvent(null);
    setIsAddEventOpen(false);
    setSuccessMessage(existingEvent ? "Event updated Successfully" : "Event Added Successfully");
    invalidateCacheTopics(["events"]);
    void fetchEvents({ force: true });
    setActiveTab(isSystemAdmin ? "pending" : "all");

    return data;
  };

  const handleViewPDF = (fileName) => {
    if (!fileName || fileName === "—") {
      setEventsError("No PDF file is available for this event.");
      return;
    }

    const fileUrl = fileName.startsWith("http")
      ? fileName
      : `${apiBaseUrl}${fileName.startsWith("/") ? "" : "/uploads/"}${fileName}`;

    window.open(fileUrl, "_blank", "noopener,noreferrer");
  };

  const handleViewEvent = async (event) => {
    setSuccessMessage("");
    try {
      const response = await fetch(apiUrl(`/api/events/${event.id}`));
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load event.");
      setViewEvent(data.event);
    } catch (error) {
      setEventsError(error.message);
    }
  };

  const handleSaveKioskSettings = async (eventId, formData) => {
    const userId = user?.id || user?.user_id;
    if (!userId) throw new Error("Current user information is missing.");
    formData.append("requested_by_user_id", String(userId));
    const response = await fetch(apiUrl(`/api/events/${eventId}/configuration`), {
      method: "PUT",
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to save event configuration.");
    setViewEvent(null);
    setSuccessMessage("Kiosk Settings is saved Successfully");
    invalidateCacheTopics(["events"]);
    await fetchEvents({ force: true });
    return data.event;
  };

  const isOwnedByCurrentAdmin = useCallback(
    (event) => belongsToEventAdmin(event, user?.id, currentAdminName),
    [user?.id, currentAdminName]
  );

  const historyEvents = events.filter((event) => {
    if (isEventAdmin && !isOwnedByCurrentAdmin(event)) return false;
    return isPastEvent(event, today);
  });

  const activeEvents = events.filter((event) => !isPastEvent(event, today));
  const visibleEvents = isEventAdmin
    ? activeEvents.filter(isOwnedByCurrentAdmin)
    : activeEvents;

  const filteredEvents = visibleEvents.filter((event) => {
    if (activeTab !== "all") {
      if (event.status !== activeTab) return false;
      if (activeTab === "approved" && !isCurrentApprovedEvent(event, today)) {
        return false;
      }
    }

    const search = searchTerm.toLowerCase().trim();
    if (!search) return true;

    return (
      event.name.toLowerCase().includes(search) ||
      event.department.toLowerCase().includes(search) ||
      event.majorProgram.toLowerCase().includes(search) ||
      event.yearLevel.toLowerCase().includes(search)
    );
  });

  const pendingCount = visibleEvents.filter((event) => event.status === "pending").length;
  const approvedCount = visibleEvents.filter((event) => isCurrentApprovedEvent(event, today)).length;
  const declinedCount = visibleEvents.filter((event) => event.status === "declined").length;

  return {
    canAccess,
    isSystemAdmin,
    isEventAdmin,
    activeTab,
    setActiveTab,
    searchTerm,
    setSearchTerm,
    isAddEventOpen,
    setIsAddEventOpen,
    isHistoryOpen,
    setIsHistoryOpen,
    viewEvent,
    setViewEvent,
    events,
    visibleEvents,
    filteredEvents,
    historyEvents,
    isLoadingEvents,
    eventsError,
    successMessage,
    setSuccessMessage,
    editingEvent,
    setEditingEvent,
    declineTargetEvent,
    declineReason,
    setDeclineReason,
    declineError,
    setDeclineError,
    pendingCount,
    approvedCount,
    declinedCount,
    handleApprove,
    handleDeclineClick,
    closeDeclineModal,
    handleDeclineSubmit,
    handleDelete,
    handleAddEvent,
    handleEditEvent,
    handleCreateEvent,
    handleViewPDF,
    handleViewEvent,
    handleSaveKioskSettings,
  };
}
