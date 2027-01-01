import {
  faCalendarDays,
  faUserCheck,
  faCircleCheck,
  faUserClock,
  faClock,
} from "@fortawesome/free-solid-svg-icons";
import { faCertificate } from "../../../utils/icons.js";

export function mapDashboardEvent(event) {
  return {
    id: event.id,
    eventAdminId: event.event_admin_id,
    eventName: event.event_name || "Untitled Event",
    isSeminar: Boolean(Number(event.is_seminar ?? event.isSeminar ?? 0)),
    date: String(event.event_date || "").slice(0, 10),
    timeStart: event.time_start || "",
    timeEnd: event.time_end || "",
    time: [event.time_start, event.time_end].filter(Boolean).join(" - "),
    location: event.location || event.venue || "Location not set",
    status: event.status || event.event_status || "pending",
    eventAdmin: event.event_admin_name || "Unknown Admin",
    registrations: Number(event.registrations || 0),
    expectedAttendees: Number(event.expected_attendees || 0),
    attendees: Number(event.attendees || 0),
    certificates: Number(event.certificates || 0),
    latestAttendees: Array.isArray(event.latest_attendees) ? event.latest_attendees : [],
    latestCertificate: event.latest_certificate || null,
  };
}

export function mapRecentActivity(item) {
  return {
    id: item.id,
    type: item.id?.startsWith("checkin-")
      ? "attendance"
      : item.id?.startsWith("cert-")
        ? "certificate"
        : item.action === "Event approved"
          ? "approval"
          : "event",
    title: item.action || "System activity",
    description: item.target || "",
    time: item.time || "Recently",
  };
}

export function resolvePendingActionIcon(actionId) {
  if (actionId === "pending-students") return faUserClock;
  if (actionId === "missing-templates") return faCertificate;
  if (actionId === "kiosk-config") return faCalendarDays;
  return faClock;
}

export function getActivityIcon(type) {
  if (type === "attendance") return faUserCheck;
  if (type === "certificate") return faCertificate;
  if (type === "approval") return faCircleCheck;
  return faCalendarDays;
}

export function formatDashboardDate(dateString) {
  if (!dateString) return "—";
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const getEventDate = (event) => new Date(`${event.date}T00:00:00`);
const getEventStart = (event) => new Date(`${event.date}T${event.timeStart || "00:00:00"}`);
const getEventEnd = (event) => new Date(`${event.date}T${event.timeEnd || "23:59:59"}`);

/**
 * Derives visible, upcoming, live, historical, and aggregate metrics for the dashboard.
 */
export function deriveDashboardSchedule(events, isEventAdmin, currentUserId, now = new Date()) {
  const visibleEvents = isEventAdmin
    ? events.filter((event) => Number(event.eventAdminId) === Number(currentUserId))
    : events;

  const approvedEvents = visibleEvents.filter(
    (event) => String(event.status).toLowerCase() === "approved"
  );

  const upcomingEvents = [...approvedEvents]
    .filter((event) => getEventStart(event) > now)
    .sort((a, b) => getEventStart(a) - getEventStart(b));

  const eventHistory = [...approvedEvents]
    .filter((event) => getEventDate(event) < now)
    .filter((event) => getEventDate(event).getFullYear() === now.getFullYear())
    .sort((a, b) => getEventDate(b) - getEventDate(a));

  const currentEvent = approvedEvents.find(
    (event) => getEventStart(event) <= now && getEventEnd(event) >= now
  ) || null;

  return {
    visibleEvents,
    upcomingEvents,
    eventHistory,
    currentEvent,
    totalEvents: visibleEvents.length,
    totalRegistrations: visibleEvents.reduce((sum, e) => sum + Number(e.registrations || 0), 0),
    totalAttendees: visibleEvents.reduce((sum, e) => sum + Number(e.attendees || 0), 0),
  };
}
