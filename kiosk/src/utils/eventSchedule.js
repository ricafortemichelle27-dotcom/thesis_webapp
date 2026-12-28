import { isAlwaysOpenTestEvent } from "./testingEvent.js";

/**
 * Parses an ISO calendar date and HH:MM / 12h clock string into a local epoch timestamp.
 */
export function toDateTime(date, time) {
  if (typeof date !== "string" || typeof time !== "string") {
    return null;
  }

  const dateMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = time.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!dateMatch || !timeMatch) {
    return null;
  }

  let hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const suffix = timeMatch[3]?.toUpperCase();

  if (minute > 59 || (suffix ? hour < 1 || hour > 12 : hour > 23)) {
    return null;
  }

  if (suffix) {
    hour = (hour % 12) + (suffix === "PM" ? 12 : 0);
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);

  const result = new Date(year, month - 1, day, hour, minute);
  if (
    result.getFullYear() !== year ||
    result.getMonth() !== month - 1 ||
    result.getDate() !== day ||
    result.getHours() !== hour ||
    result.getMinutes() !== minute
  ) {
    return null;
  }

  return result.getTime();
}

/**
 * Evaluates all attendance and kiosk detail windows against the current timestamp.
 */
export function computeEventScheduleState(event, now, { enablePreview = false } = {}) {
  if (isAlwaysOpenTestEvent(event)) {
    return {
      validSchedule: true,
      regularOpen: true,
      lateOpen: false,
      lateAttendanceOpen: false,
      attendanceOpen: true,
      checkoutOpen: true,
      attendanceOutOpen: true,
      viewOpen: true,
    };
  }

  const date = event?.date || event?.eventDate || "";
  const attendanceStart = toDateTime(date, event?.attendanceStartTime);
  const attendanceEnd = toDateTime(date, event?.attendanceEndTime);
  const eventStart = toDateTime(date, event?.startTime);
  const eventEnd = toDateTime(date, event?.endTime);
  const lateCutoff = toDateTime(date, event?.lateCutoffTime);

  const validSchedule =
    [attendanceStart, attendanceEnd, eventStart, eventEnd, lateCutoff].every(
      (value) => value !== null
    ) &&
    attendanceStart < attendanceEnd &&
    attendanceEnd <= eventStart &&
    eventStart < eventEnd &&
    eventStart < lateCutoff &&
    lateCutoff <= eventEnd;

  const regularOpen = validSchedule && now >= attendanceStart && now < attendanceEnd;
  const lateOpen = validSchedule && now >= eventStart && now < lateCutoff;
  const attendanceOpen = regularOpen || lateOpen;
  const checkoutOpen = validSchedule && now >= eventEnd;
  const scheduledViewOpen = validSchedule && now >= eventStart && now < eventEnd;
  const viewOpen = Boolean(event) && (enablePreview || scheduledViewOpen);

  return {
    validSchedule,
    regularOpen,
    lateOpen,
    lateAttendanceOpen: lateOpen,
    attendanceOpen,
    checkoutOpen,
    attendanceOutOpen: checkoutOpen,
    viewOpen,
  };
}
