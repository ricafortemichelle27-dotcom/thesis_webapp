export const YEAR_LEVEL_OPTIONS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

export function normalizeStudentRow(row) {
  const rawStatus = String(row.status || "pending").toLowerCase();
  const mappedStatus =
    rawStatus === "approved" || rawStatus === "active"
      ? "Approved"
      : rawStatus === "rejected" || rawStatus === "inactive"
        ? "Rejected"
        : "Pending";

  return {
    id: row.id,
    lastName: row.lastname || "",
    firstName: row.firstname || "",
    middleName: row.middlename || "",
    suffix: row.suffix || "",
    studentId: row.student_id || "",
    email: row.email || "",
    department: row.department || "",
    major: row.major_program || "",
    yearLevel: row.year_level || "",
    rawStatus,
    status: mappedStatus,
  };
}

export function getStudentStatusCounts(students) {
  return students.reduce(
    (counts, student) => {
      counts.total += 1;
      if (student.status === "Pending") counts.Pending += 1;
      else if (student.status === "Approved") counts.Approved += 1;
      else if (student.status === "Rejected") counts.Rejected += 1;
      return counts;
    },
    { total: 0, Pending: 0, Approved: 0, Rejected: 0 }
  );
}

export function filterStudents(students, studentStatus, searchTerm) {
  const search = searchTerm.toLowerCase();

  return students.filter((student) => {
    const matchesStatus = student.status === studentStatus;
    const matchesSearch =
      student.lastName.toLowerCase().includes(search) ||
      student.firstName.toLowerCase().includes(search) ||
      student.middleName.toLowerCase().includes(search) ||
      (student.suffix || "").toLowerCase().includes(search) ||
      student.studentId.toLowerCase().includes(search) ||
      (student.email || "").toLowerCase().includes(search) ||
      student.department.toLowerCase().includes(search) ||
      student.major.toLowerCase().includes(search);

    return matchesStatus && matchesSearch;
  });
}

export function filterEventAdmins(eventAdmins, searchTerm) {
  const search = searchTerm.toLowerCase().trim();

  return eventAdmins.filter(
    (admin) =>
      (admin.fullname || "").toLowerCase().includes(search) ||
      (admin.email || "").toLowerCase().includes(search) ||
      (admin.organization || "").toLowerCase().includes(search)
  );
}

export function getAdminInitials(fullname) {
  return (fullname || "Unknown")
    .split(" ")
    .filter(Boolean)
    .map((name) => name.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
