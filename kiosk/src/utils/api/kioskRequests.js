import { apiUrl } from "./client.js";
import { normalizeKioskEvent } from "./eventNormalizer.js";

const PROGRAM_ALIASES = {
  "BS Business Administration – Business Economics": "BS Business Administration-Business Economics",
  "BS Business Administration – Human Resource Management": "BS Business Administration-Human Resource Management",
  "BS Business Administration – Marketing Management": "BS Business Administration-Marketing",
  "Bachelor of Secondary Education – Mathematics": "BSEd Mathematics",
  "Bachelor of Secondary Education – English": "BSEd English",
  "Bachelor of Secondary Education – Science": "BSEd Science",
};

const SUFFIX_TOKENS = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv", "v"]);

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
    const error = new Error(data.message || "Approved event not found.");
    error.status = response.status;
    throw error;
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
  const explicitFirst = String(formData?.firstName ?? formData?.firstname ?? "").trim();
  const explicitLast = String(formData?.lastName ?? formData?.lastname ?? "").trim();
  const explicitMiddle = String(formData?.middleName ?? formData?.middlename ?? "").trim();
  const explicitSuffix = String(formData?.suffix || "").trim();

  const studentId = String(formData?.studentNumber ?? formData?.student_id ?? "").trim();
  const email = String(formData?.email || "").trim().toLowerCase() || null;
  const department = String(formData?.department || "").trim();
  const rawProgram = String(formData?.program ?? formData?.major_program ?? "").trim();
  const majorProgram = PROGRAM_ALIASES[rawProgram] || rawProgram || null;
  const yearLevel = String(formData?.yearLevel ?? formData?.year_level ?? "").trim() || null;

  let firstname = explicitFirst;
  let lastname = explicitLast;
  let middlename = explicitMiddle || null;
  let suffix = explicitSuffix || null;

  if (!firstname && !lastname && fullName) {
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
  }

  return {
    student_id: studentId,
    lastname,
    firstname,
    middlename,
    suffix,
    email,
    department,
    major_program: majorProgram,
    year_level: yearLevel,
  };
}
