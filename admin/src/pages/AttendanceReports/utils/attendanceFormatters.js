/**
 * Computes rounded attendance percentage for a single report or aggregate total.
 */
export function calculateAttendanceRate(present, attendees) {
  return attendees > 0 ? Math.round((present / attendees) * 100) : 0;
}

/**
 * Returns up to two uppercase initials for an administrator display name.
 */
export function getAdminInitials(name = "") {
  return String(name)
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .substring(0, 2);
}

/**
 * Computes top-level summary metrics across attendance report rows.
 */
export function computeAttendanceSummary(records) {
  const totalEvents = records.length;
  const totalAttendees = records.reduce((sum, record) => sum + record.attendees, 0);
  const totalPresent = records.reduce((sum, record) => sum + record.present, 0);

  return {
    totalEvents,
    totalAttendees,
    totalPresent,
    overallRate: calculateAttendanceRate(totalPresent, totalAttendees),
  };
}
