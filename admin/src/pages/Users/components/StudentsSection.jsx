import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import StudentSummaryCards from "./StudentSummaryCards.jsx";

const STUDENT_TABS = ["Pending", "Approved", "Rejected"];

/**
 * Renders the Students registration management tab, search bar, and approval table.
 */
function StudentsSection({
  studentCounts,
  studentStatus,
  onSelectStatus,
  searchTerm,
  onChangeSearch,
  filteredStudents,
  highlightedStudentIds,
  isLoadingStudents,
  studentsError,
  onViewStudent,
  onApproveStudent,
  onRejectStudent,
  onUpdateStudent,
  onDeleteStudent,
}) {
  return (
    <div className="users-content">
      <StudentSummaryCards counts={studentCounts} />

      <div className="management-card">
        <div className="management-header">
          <div>
            <h2>Student Registrations</h2>
            <p>Manage student registrations submitted through the kiosk</p>
          </div>
        </div>

        <div className="student-tabs">
          {STUDENT_TABS.map((statusTab) => (
            <button
              key={statusTab}
              className={
                studentStatus === statusTab
                  ? "student-tab active"
                  : "student-tab"
              }
              onClick={() => onSelectStatus(statusTab)}
            >
              {statusTab}
              <span>{studentCounts[statusTab]}</span>
            </button>
          ))}
        </div>

        <div className="table-controls">
          <div className="users-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => onChangeSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th>Last Name</th>
                <th>First Name</th>
                <th>Middle Name</th>
                <th>Suffix</th>
                <th>Student ID</th>
                <th>Email Address</th>
                <th>Department</th>
                <th>Major / Program</th>
                <th>Year Level</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {isLoadingStudents ? (
                <tr>
                  <td colSpan="10" className="empty-table">
                    Loading students...
                  </td>
                </tr>
              ) : studentsError ? (
                <tr>
                  <td colSpan="10" className="empty-table">
                    {studentsError}
                  </td>
                </tr>
              ) : filteredStudents.length > 0 ? (
                filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    data-student-id={student.id}
                    className={
                      highlightedStudentIds?.has(Number(student.id))
                        ? "is-notification-highlighted"
                        : undefined
                    }
                  >
                    <td><strong>{student.lastName}</strong></td>
                    <td>{student.firstName}</td>
                    <td>{student.middleName}</td>
                    <td>{student.suffix || ""}</td>
                    <td><span className="student-id">{student.studentId}</span></td>
                    <td>{student.email || "—"}</td>
                    <td>{student.department}</td>
                    <td>{student.major}</td>
                    <td>{student.yearLevel}</td>
                    <td>
                      <div className="user-actions">
                        <button
                          className="user-action-button view"
                          title="View Student"
                          onClick={() => onViewStudent(student)}
                        >
                          👁
                        </button>

                        {student.status === "Pending" && (
                          <>
                            <button
                              className="user-action-button approve"
                              title="Approve Registration"
                              onClick={() => onApproveStudent(student.id)}
                            >
                              <FontAwesomeIcon icon={faCircleCheck} />
                            </button>

                            <button
                              className="user-action-button reject"
                              title="Reject Registration"
                              onClick={() => onRejectStudent(student.id)}
                            >
                              ✕
                            </button>
                          </>
                        )}

                        <button
                          className="user-action-button edit"
                          title="Update Student"
                          onClick={() => onUpdateStudent(student)}
                        >
                          ✎
                        </button>

                        <button
                          className="user-action-button delete"
                          title="Delete Student"
                          onClick={() => onDeleteStudent(student.id)}
                        >
                          🗑
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="10" className="empty-table">
                    No {studentStatus.toLowerCase()} registrations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <p>
            Showing {filteredStudents.length}{" "}
            {studentStatus.toLowerCase()} registration
            {filteredStudents.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>
    </div>
  );
}

export default StudentsSection;
