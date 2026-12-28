import { departmentOptions, getPrograms } from "../../../utils/academicStructure.js";
import { YEAR_LEVEL_OPTIONS } from "../utils/userMappers.js";
import UsersModalShell from "./UsersModalShell.jsx";

/**
 * View and Edit dialogs for Student records.
 */
function StudentModals({
  viewingStudent,
  onCloseView,
  editingStudent,
  onCloseEdit,
  studentForm,
  setStudentForm,
  modalError,
  onSaveEdit,
}) {
  return (
    <>
      {viewingStudent && (
        <UsersModalShell
          title="Student Information"
          subtitle={viewingStudent.studentId}
          onClose={onCloseView}
        >
          <div className="users-modal-body">
            <div className="users-detail-grid">
              <div>
                <span>Full Name</span>
                <strong>
                  {[
                    viewingStudent.firstName,
                    viewingStudent.middleName,
                    viewingStudent.lastName,
                    viewingStudent.suffix,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                </strong>
              </div>
              <div><span>Student ID</span><strong>{viewingStudent.studentId}</strong></div>
              <div><span>Email</span><strong>{viewingStudent.email || "—"}</strong></div>
              <div><span>Department</span><strong>{viewingStudent.department}</strong></div>
              <div><span>Major / Program</span><strong>{viewingStudent.major}</strong></div>
              <div><span>Year Level</span><strong>{viewingStudent.yearLevel}</strong></div>
              <div><span>Status</span><strong>{viewingStudent.status}</strong></div>
            </div>
          </div>
        </UsersModalShell>
      )}

      {editingStudent && (
        <UsersModalShell
          title="Update Student"
          subtitle={editingStudent.studentId}
          onClose={onCloseEdit}
        >
          <form className="users-modal-form" onSubmit={onSaveEdit}>
            {modalError && <div className="users-modal-error">{modalError}</div>}
            <div className="users-form-grid">
              <label>
                Student ID
                <input
                  type="text"
                  value={studentForm.studentId}
                  onChange={(e) => setStudentForm({ ...studentForm, studentId: e.target.value })}
                  required
                />
              </label>
              <label>
                Last Name
                <input
                  type="text"
                  value={studentForm.lastName}
                  onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })}
                  required
                />
              </label>
              <label>
                First Name
                <input
                  type="text"
                  value={studentForm.firstName}
                  onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })}
                  required
                />
              </label>
              <label>
                Middle Name
                <input
                  type="text"
                  value={studentForm.middleName}
                  onChange={(e) => setStudentForm({ ...studentForm, middleName: e.target.value })}
                />
              </label>
              <label>
                Suffix
                <input
                  type="text"
                  value={studentForm.suffix}
                  onChange={(e) => setStudentForm({ ...studentForm, suffix: e.target.value })}
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                />
              </label>
              <label>
                Department
                <select
                  value={studentForm.department}
                  onChange={(e) => {
                    const nextDept = e.target.value;
                    const nextPrograms = getPrograms(nextDept);
                    setStudentForm({
                      ...studentForm,
                      department: nextDept,
                      major: nextPrograms[0]?.name || "",
                    });
                  }}
                >
                  {departmentOptions.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </label>
              <label>
                Major / Program
                <select
                  value={studentForm.major}
                  onChange={(e) => setStudentForm({ ...studentForm, major: e.target.value })}
                >
                  {getPrograms(studentForm.department).map((prog) => (
                    <option key={prog.name} value={prog.name}>{prog.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Year Level
                <select
                  value={studentForm.yearLevel}
                  onChange={(e) => setStudentForm({ ...studentForm, yearLevel: e.target.value })}
                >
                  {YEAR_LEVEL_OPTIONS.map((yl) => (
                    <option key={yl} value={yl}>{yl}</option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select
                  value={studentForm.status}
                  onChange={(e) => setStudentForm({ ...studentForm, status: e.target.value })}
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
            </div>
            <div className="users-modal-actions">
              <button type="button" className="users-modal-cancel" onClick={onCloseEdit}>Cancel</button>
              <button type="submit" className="users-modal-save">Save Changes</button>
            </div>
          </form>
        </UsersModalShell>
      )}
    </>
  );
}

export default StudentModals;
