const defaultApiHost =
  typeof window !== "undefined" && window.location?.hostname
    ? window.location.hostname
    : "localhost";
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || `http://${defaultApiHost}:5000`
).replace(/\/$/, "");

const PROGRAM_ALIASES = {
  "BS Business Administration – Business Economics": "BS Business Administration-Business Economics",
  "BS Business Administration – Human Resource Management": "BS Business Administration-Human Resource Management",
  "BS Business Administration – Marketing Management": "BS Business Administration-Marketing",
  "Bachelor of Secondary Education – Mathematics": "BSEd Mathematics",
  "Bachelor of Secondary Education – English": "BSEd English",
  "Bachelor of Secondary Education – Science": "BSEd Science",
};

const SUFFIX_TOKENS = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv", "v"]);

function apiUrl(path) {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

function assetUrl(path) {
  if (!path || typeof path !== "string") return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return apiUrl(path);
}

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
  if (startMinutes === null || endMinutes === null || startMinutes >= endMinutes) {
    return {
      attendanceStartTime: "",
      attendanceEndTime: "",
      lateCutoffTime: "",
    };
  }
  const attendanceStartMinutes = Math.max(0, startMinutes - 60);
  const lateOffset = Math.max(1, Math.min(30, Math.floor((endMinutes - startMinutes) / 2)));
  const lateCutoffMinutes = Math.min(endMinutes, startMinutes + lateOffset);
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

export function normalizeKioskEvent(raw) {
  if (!raw || typeof raw !== "object") return null;

  const eventDate = String(raw.date || raw.eventDate || raw.event_date || "").slice(0, 10);
  const startTime = toHHMM(raw.startTime || raw.time_start || "");
  const endTime = toHHMM(raw.endTime || raw.time_end || "");
  const derived = deriveScheduleWindow(startTime, endTime);

  const rawImage = raw.imageUrl || raw.background_display_photo || raw.event_logo || raw.image || "";
  const rawLogo = raw.logoUrl || raw.event_logo || "";
  const status = raw.status || (raw.published ? "approved" : "");
  const speakers = Array.isArray(raw.speakers)
    ? raw.speakers.map((speaker) => (
      typeof speaker === "object" && speaker !== null
        ? {
          ...speaker,
          name: speaker.name || speaker.fullName || "",
          photo: assetUrl(speaker.photo || speaker.speaker_photo || speaker.imageUrl || ""),
          topic: speaker.topic || speaker.description || speaker.speaker_description || "",
        }
        : speaker
    ))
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
    speakers,
    eligibility: formatEligibilitySummary(raw.eligibility),
    eligibilityRules: Array.isArray(raw.eligibility) ? raw.eligibility : [],
  };
}

export async function fetchKioskEvents(signal) {
  const response = await fetch(apiUrl("/api/kiosk/events"), { signal });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Failed to load approved kiosk events.");
  }
  return (Array.isArray(data.events) ? data.events : [])
    .map(normalizeKioskEvent)
    .filter(Boolean);
}

export async function fetchKioskEventById(eventId, signal) {
  const response = await fetch(apiUrl(`/api/kiosk/events/${encodeURIComponent(eventId)}`), { signal });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Approved event not found.");
  }
  return normalizeKioskEvent({ ...data.event, status: data.event?.status || "approved" });
}

export async function registerStudentCentral(profile) {
  const response = await fetch(apiUrl("/api/students"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  if (response.status === 409 || response.ok) {
    return response.json().catch(() => ({}));
  }
  const data = await response.json().catch(() => ({}));
  throw new Error(data.message || "Unable to sync student registration to central server.");
}

export function buildStudentProfileFromForm(formData) {
  const fullName = String(formData?.fullName || "").trim();
  const studentId = String(formData?.studentNumber || "").trim();
  const department = String(formData?.department || "").trim();
  const rawProgram = String(formData?.program || "").trim();
  const majorProgram = PROGRAM_ALIASES[rawProgram] || rawProgram || null;
  const yearLevel = String(formData?.yearLevel || "").trim() || null;

  let firstname = "";
  let lastname = "";
  let middlename = null;
  let suffix = null;

  if (fullName.includes(",")) {
    const [lastPart, restPart = ""] = fullName.split(",", 2);
    lastname = lastPart.trim();
    const restTokens = restPart.trim().split(/\s+/).filter(Boolean);
    if (restTokens.length > 1 && SUFFIX_TOKENS.has(restTokens[restTokens.length - 1].toLowerCase())) {
      suffix = restTokens.pop();
    }
    firstname = restTokens.shift() || "";
    middlename = restTokens.length ? restTokens.join(" ") : null;
  } else {
    const tokens = fullName.split(/\s+/).filter(Boolean);
    if (tokens.length > 2 && SUFFIX_TOKENS.has(tokens[tokens.length - 1].toLowerCase())) {
      suffix = tokens.pop();
    }
    if (tokens.length >= 2) {
      firstname = tokens.shift();
      lastname = tokens.pop();
      middlename = tokens.length ? tokens.join(" ") : null;
    }
  }

  return {
    student_id: studentId,
    lastname,
    firstname,
    middlename,
    suffix,
    department,
    major_program: majorProgram,
    year_level: yearLevel,
  };
}
