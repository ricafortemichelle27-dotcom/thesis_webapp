import { computeEventScheduleState } from "../../../utils/eventSchedule.js";

export const firstAvailable = (...items) =>
  items.find((x) => typeof x === "string" && x.trim()) || "";

export const asArray = (x) => (Array.isArray(x) ? x : []);

export const mediaSource = (x) =>
  typeof x === "string" ? x : firstAvailable(x?.url, x?.src, x?.imageUrl, x?.videoUrl);

export const mediaKind = (x) =>
  x?.type === "video" ||
  x?.mediaType === "video" ||
  /\.(mp4|webm|ogg)(\?|#|$)/i.test(mediaSource(x))
    ? "video"
    : "image";

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function buildApprovedGallery(event, eventId) {
  return asArray(event?.gallery || event?.media || event?.highlights)
    .filter(
      (item) =>
        item &&
        typeof item === "object" &&
        item.status === "approved" &&
        String(item.eventId) === String(eventId)
    )
    .map((item) => ({
      src: mediaSource(item),
      type: mediaKind(item),
      label: firstAvailable(item.caption, item.title),
    }))
    .filter((item) => item.src);
}

export function computeAttendanceWindows(event, now) {
  const { lateAttendanceOpen, attendanceOutOpen } = computeEventScheduleState(event, now);
  return { lateAttendanceOpen, attendanceOutOpen };
}
