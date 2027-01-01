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
 * Returns the local end-of-day epoch timestamp (23:59:59.999) for an ISO calendar date.
 */
export function toEndOfDay(date) {
  if (typeof date !== "string") {
    return null;
  }

  const dateMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateMatch) {
    return null;
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);

  const result = new Date(year, month - 1, day, 23, 59, 59, 999);
  if (
    result.getFullYear() !== year ||
    result.getMonth() !== month - 1 ||
    result.getDate() !== day
  ) {
    return null;
  }

  return result.getTime();
}

export const CHECKOUT_LEAD_MINUTES = 30;
export const CHECKOUT_LEAD_MS = CHECKOUT_LEAD_MINUTES * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Evaluates all attendance and kiosk detail windows against the current timestamp.
 */
export function computeEventScheduleState(event, now) {
  const date = event?.date || event?.eventDate || "";
  const attendanceStart = toDateTime(date, event?.attendanceStartTime);
  const attendanceEnd = toDateTime(date, event?.attendanceEndTime);
  const eventStart = toDateTime(date, event?.startTime);
  const rawEventEnd = toDateTime(date, event?.endTime);
  const rawLateCutoff = toDateTime(date, event?.lateCutoffTime);
  const eventEnd =
    rawEventEnd !== null && eventStart !== null && rawEventEnd <= eventStart
      ? rawEventEnd + DAY_MS
      : rawEventEnd;
  const lateCutoff =
    rawLateCutoff !== null && eventStart !== null && rawLateCutoff <= eventStart
      ? rawLateCutoff + DAY_MS
      : rawLateCutoff;

  const validSchedule =
    [attendanceStart, attendanceEnd, eventStart, eventEnd, lateCutoff].every(
      (value) => value !== null
    ) &&
    attendanceStart <= attendanceEnd &&
    attendanceEnd <= eventStart &&
    eventStart < eventEnd &&
    eventStart < lateCutoff &&
    lateCutoff <= eventEnd;

  const eventDayEnd = toEndOfDay(date);
  const checkoutStart = validSchedule
    ? Math.max(eventStart, eventEnd - CHECKOUT_LEAD_MS)
    : null;
  const checkoutEnd = validSchedule
    ? Math.max(eventDayEnd ?? eventEnd, eventEnd)
    : null;

  if (isAlwaysOpenTestEvent(event)) {
    const testCheckoutStart =
      eventStart !== null && eventEnd !== null && eventStart < eventEnd
        ? Math.max(eventStart, eventEnd - CHECKOUT_LEAD_MS)
        : null;
    const testCheckoutEnd =
      eventDayEnd !== null && eventEnd !== null
        ? Math.max(eventDayEnd, eventEnd)
        : eventDayEnd ?? eventEnd;
    return {
      validSchedule: true,
      regularOpen: true,
      lateOpen: false,
      lateAttendanceOpen: false,
      attendanceOpen: true,
      checkoutOpen: true,
      attendanceOutOpen: true,
      postEventCheckoutOpen: false,
      viewOpen: true,
      attendanceStart,
      attendanceEnd,
      eventStart,
      eventEnd,
      lateCutoff,
      checkoutStart: testCheckoutStart,
      checkoutEnd: testCheckoutEnd,
    };
  }

  const regularOpen = validSchedule && now >= attendanceStart && now < attendanceEnd;
  const checkoutOpen = validSchedule && now >= checkoutStart && now <= checkoutEnd;
  const postEventCheckoutOpen = checkoutOpen && now > eventEnd;
  const lateOpen = validSchedule && now >= eventStart && now < lateCutoff && !checkoutOpen;
  const attendanceOpen = regularOpen || lateOpen;
  const viewOpen = Boolean(event);

  return {
    validSchedule,
    regularOpen,
    lateOpen,
    lateAttendanceOpen: lateOpen,
    attendanceOpen,
    checkoutOpen,
    attendanceOutOpen: checkoutOpen,
    postEventCheckoutOpen,
    viewOpen,
    attendanceStart,
    attendanceEnd,
    eventStart,
    eventEnd,
    lateCutoff,
    checkoutStart,
    checkoutEnd,
  };
}

/**
 * Resolves the active attendance scan mode for the background fingerprint listener.
 * Returns null when the event is not currently within any attendance window.
 */
export function resolveBackgroundAttendanceMode(event, now = Date.now()) {
  if (!event?.id) return null;

  if (isAlwaysOpenTestEvent(event)) {
    const date = event?.date || event?.eventDate || "";
    const eventStart = toDateTime(date, event?.startTime);
    const rawEventEnd = toDateTime(date, event?.endTime);
    const eventEnd =
      rawEventEnd !== null && eventStart !== null && rawEventEnd <= eventStart
        ? rawEventEnd + DAY_MS
        : rawEventEnd;
    if (
      eventStart !== null &&
      eventEnd !== null &&
      eventStart < eventEnd &&
      now >= Math.max(eventStart, eventEnd - CHECKOUT_LEAD_MS)
    ) {
      return "out";
    }
    return "in";
  }

  const state = computeEventScheduleState(event, now);
  if (!state.validSchedule) return null;
  if (state.checkoutOpen) return "out";
  if (state.regularOpen) return "in";
  if (state.lateOpen) return "late-in";
  if (now >= state.attendanceStart && now < state.checkoutStart) {
    return "mid-event";
  }
  return null;
}

/**
 * Returns true only when the current time falls inside the event's configured
 * photobooth schedule (`photobooth_start` to `photobooth_end`).
 */
export function isPhotoboothAvailableNow(event, now = Date.now()) {
  const startStr = event?.photobooth_start || event?.photoboothStart || "";
  const endStr = event?.photobooth_end || event?.photoboothEnd || "";
  if (!startStr || !endStr) return false;

  const date = event?.date || event?.eventDate || "";
  const startTs = toDateTime(date, startStr);
  const rawEndTs = toDateTime(date, endStr);
  if (startTs === null || rawEndTs === null) return false;

  const endTs = rawEndTs <= startTs ? rawEndTs + DAY_MS : rawEndTs;
  return now >= startTs && now <= endTs;
}
