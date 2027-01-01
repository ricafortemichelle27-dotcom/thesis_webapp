import { assetUrl } from "./client.js";

function toHHMM(value) {
  if (typeof value !== "string") return "";
  const match = value.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return value.trim();
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function toMinutes(hhmm) {
  const match = String(hhmm || "").match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

function fromMinutes(total) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, total));
  const hour = String(Math.floor(clamped / 60)).padStart(2, "0");
  const minute = String(clamped % 60).padStart(2, "0");
  return `${hour}:${minute}`;
}

function deriveScheduleWindow(startTime, endTime) {
  const startMinutes = toMinutes(startTime);
  const endMinutes = toMinutes(endTime);
  if (startMinutes === null || endMinutes === null) {
    return {
      attendanceStartTime: "",
      attendanceEndTime: "",
      lateCutoffTime: "",
    };
  }

  const effectiveEnd = endMinutes <= startMinutes ? endMinutes + 24 * 60 : endMinutes;
  const attendanceStartMinutes = Math.max(0, startMinutes - 60);
  const lateOffset = Math.max(1, Math.min(30, Math.floor((effectiveEnd - startMinutes) / 2)));
  const lateCutoffMinutes = Math.min(effectiveEnd, startMinutes + lateOffset) % (24 * 60);

  return {
    attendanceStartTime: fromMinutes(attendanceStartMinutes),
    attendanceEndTime: fromMinutes(startMinutes),
    lateCutoffTime: fromMinutes(lateCutoffMinutes),
  };
}

function formatEligibilitySummary(eligibility) {
  if (typeof eligibility === "string") return eligibility;
  if (!Array.isArray(eligibility) || eligibility.length === 0) return "";
  return eligibility
    .map((rule) => {
      if (!rule || typeof rule !== "object") return "";
      const details = [rule.major_program, rule.year_level].filter(Boolean).join(" • ");
      return details ? `${rule.department} (${details})` : rule.department;
    })
    .filter(Boolean)
    .join(", ");
}

function parseSlideshowUrls(raw) {
  if (!raw) return [];
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }
  return list
    .map((url) => assetUrl(typeof url === "string" ? url.trim() : ""))
    .filter(Boolean);
}

export function normalizeKioskEvent(raw) {
  if (!raw || typeof raw !== "object") return null;

  const eventDate = String(raw.date || raw.eventDate || raw.event_date || "").slice(0, 10);
  const startTime = toHHMM(raw.startTime || raw.time_start || "");
  const endTime = toHHMM(raw.endTime || raw.time_end || "");
  const derived = deriveScheduleWindow(startTime, endTime);

  const rawImage = raw.imageUrl || raw.background_display_photo || raw.event_logo || raw.image || "";
  const rawLogo = raw.logoUrl || raw.event_logo || "";
  const rawWelcomeType = String(raw.welcomeMediaType || raw.welcome_media_type || "none")
    .trim()
    .toLowerCase();
  const welcomeMediaType = ["video", "slideshow"].includes(rawWelcomeType)
    ? rawWelcomeType
    : "none";
  const welcomeVideoUrl = assetUrl(raw.welcomeVideoUrl || raw.welcome_video_url || "");
  const welcomeSlideshowPhotos = parseSlideshowUrls(
    raw.welcomeSlideshowPhotos ?? raw.welcome_slideshow_photos
  );
  const status = raw.status || (raw.published ? "approved" : "");
  const speakers = Array.isArray(raw.speakers)
    ? raw.speakers.map((speaker) =>
      typeof speaker === "object" && speaker !== null
        ? {
          ...speaker,
          name: speaker.name || speaker.fullName || "",
          photo: assetUrl(speaker.photo || speaker.speaker_photo || speaker.imageUrl || ""),
          topic: speaker.topic || speaker.description || speaker.speaker_description || "",
        }
        : speaker
    )
    : [];

  return {
    ...raw,
    id: raw.id,
    name: raw.name || raw.event_name || raw.title || "",
    title: raw.title || raw.event_name || raw.name || "",
    date: eventDate,
    eventDate,
    startTime,
    endTime,
    attendanceStartTime: toHHMM(raw.attendanceStartTime) || derived.attendanceStartTime,
    attendanceEndTime: toHHMM(raw.attendanceEndTime) || derived.attendanceEndTime,
    lateCutoffTime: toHHMM(raw.lateCutoffTime) || derived.lateCutoffTime,
    venue: raw.venue || raw.location || "",
    location: raw.location || raw.venue || "",
    description: raw.description || raw.event_description || "",
    status,
    published: raw.published === true || status === "approved" || status === "published",
    kioskThemeMode: raw.kioskThemeMode || raw.kiosk_theme_mode || "wis",
    logoUrl: assetUrl(rawLogo),
    imageUrl: assetUrl(rawImage),
    welcomeMediaType,
    welcomeVideoUrl,
    welcomeSlideshowPhotos,
    guestSectionLabel:
      String(raw.guestSectionLabel || raw.guest_section_label || "").trim() ||
      "Guest Speakers",
    speakers,
    eligibility: formatEligibilitySummary(raw.eligibility),
    eligibilityRules: Array.isArray(raw.eligibility) ? raw.eligibility : [],
  };
}
