const ALL_DEPARTMENTS_LABEL = "All Departments";
const ALL_MAJOR_PROGRAMS_LABEL = "All Major/Programs";
const ALL_YEAR_LEVELS_LABEL = "All Year Levels";

export function getTodayLocalDate() {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function formatDisplayTime(timeValue) {
  if (!timeValue) {
    return "—";
  }

  return typeof timeValue === "string"
    ? timeValue.trim()
    : timeValue;
}

export function formatDisplayDate(dateValue) {
  if (!dateValue) {
    return "—";
  }

  const parsedDate = new Date(dateValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return dateValue;
  }

  return parsedDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTimeToSql({ hour, minute, period }) {
  const hourValue = Number(hour);
  let normalizedHour = hourValue;

  if (period === "AM" && hourValue === 12) {
    normalizedHour = 0;
  } else if (period === "PM" && hourValue < 12) {
    normalizedHour = hourValue + 12;
  }

  return `${String(normalizedHour).padStart(2, "0")}:${minute}:00`;
}

export function isPastEvent(event, today) {
  const date = event.eventDate || event.event_date;
  return Boolean(date && date.slice(0, 10) < today);
}

export function isCurrentApprovedEvent(event, today) {
  return event.status === "approved" && !isPastEvent(event, today);
}

export function belongsToEventAdmin(event, userId, currentAdminName) {
  return (
    Number(event.eventAdminId) === Number(userId) ||
    (!event.eventAdminId &&
      String(event.admin || "").toLowerCase() === String(currentAdminName || "").toLowerCase())
  );
}

export function summarizeEligibility(eligibility = []) {
  const departments = [
    ...new Set(eligibility.map((item) => item.department).filter(Boolean)),
  ];
  const majorPrograms = [
    ...new Set(eligibility.map((item) => item.major_program).filter(Boolean)),
  ];
  const yearLevels = [
    ...new Set(eligibility.map((item) => item.year_level).filter(Boolean)),
  ];

  return {
    department: departments.length > 0 ? departments.join(", ") : "Multiple",
    majorProgram: majorPrograms.length > 0 ? majorPrograms.join(", ") : "Multiple",
    yearLevel: yearLevels.length > 0 ? yearLevels.join(", ") : "Multiple",
  };
}

export function buildEligibilityPayload(eligibleParticipants = []) {
  const rows = [];

  eligibleParticipants.forEach((entry) => {
    const department = entry.department || ALL_DEPARTMENTS_LABEL;
    const majorPrograms =
      Array.isArray(entry.majorPrograms) && entry.majorPrograms.length > 0
        ? entry.majorPrograms
        : [ALL_MAJOR_PROGRAMS_LABEL];
    const yearLevels =
      Array.isArray(entry.yearLevels) && entry.yearLevels.length > 0
        ? entry.yearLevels
        : [ALL_YEAR_LEVELS_LABEL];

    const majorProgramValues = majorPrograms.includes(ALL_MAJOR_PROGRAMS_LABEL)
      ? [null]
      : majorPrograms;
    const yearLevelValues = yearLevels.includes(ALL_YEAR_LEVELS_LABEL)
      ? [null]
      : yearLevels;

    majorProgramValues.forEach((major_program) => {
      yearLevelValues.forEach((year_level) => {
        rows.push({
          department,
          major_program,
          year_level,
        });
      });
    });
  });

  return rows;
}
