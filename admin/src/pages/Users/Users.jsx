import Notification from "../../components/Notification/Notification.jsx";
import AddAdmin from "../../components/Modal/AddAdmin/AddAdmin";
import { useUsersManagement } from "./hooks/useUsersManagement.js";
import StudentsSection from "./components/StudentsSection.jsx";
import EventAdminsSection from "./components/EventAdminsSection.jsx";
import StudentModals from "./components/StudentModals.jsx";
import AdminModals from "./components/AdminModals.jsx";
import "./Users.css";

function Users() {
  const vm = useUsersManagement();

  return (
    <div className="users-page">
      <div className="users-type-section">
        <label>Manage Users</label>

        <select
          value={vm.userType}
          onChange={(e) => vm.handleChangeUserType(e.target.value)}
          className="user-type-select"
        >
          <option value="Students">Students</option>
          <option value="Event Admins">Event Admins</option>
        </select>
      </div>

      {vm.userType === "Students" && (
        <StudentsSection
          studentCounts={vm.studentCounts}
          studentStatus={vm.studentStatus}
          onSelectStatus={vm.setStudentStatus}
          searchTerm={vm.searchTerm}
          onChangeSearch={vm.setSearchTerm}
          filteredStudents={vm.filteredStudents}
          highlightedStudentIds={vm.highlightedStudentIds}
          isLoadingStudents={vm.isLoadingStudents}
          studentsError={vm.studentsError}
          onViewStudent={vm.handleViewStudent}
          onApproveStudent={vm.handleApproveStudent}
          onRejectStudent={vm.handleRejectStudent}
          onUpdateStudent={vm.handleUpdateStudent}
          onDeleteStudent={vm.handleDeleteStudent}
        />
      )}

      {vm.userType === "Event Admins" && (
        <EventAdminsSection
          eventAdmins={vm.eventAdmins}
          filteredEventAdmins={vm.filteredEventAdmins}
          isLoadingEventAdmins={vm.isLoadingEventAdmins}
          eventAdminError={vm.eventAdminError}
          searchTerm={vm.searchTerm}
          onChangeSearch={vm.setSearchTerm}
          onOpenAddAdmin={() => vm.setShowAddAdmin(true)}
          onViewAdmin={vm.handleViewEventAdmin}
          onUpdateAdmin={vm.handleUpdateEventAdmin}
          onOpenAssignEvents={vm.handleOpenAssignEvents}
          onToggleStatus={vm.toggleEventAdminStatus}
          onDeleteAdmin={vm.handleDeleteEventAdmin}
        />
      )}

      <Notification
        message={vm.successMessage}
        onDismiss={() => vm.setSuccessMessage("")}
      />

      {vm.showAddAdmin && (
        <AddAdmin
          onClose={() => vm.setShowAddAdmin(false)}
          onSubmit={vm.handleAddEventAdmin}
        />
      )}

      <StudentModals
        viewingStudent={vm.viewingStudent}
        onCloseView={() => vm.setViewingStudent(null)}
        editingStudent={vm.editingStudent}
        onCloseEdit={() => vm.setEditingStudent(null)}
        studentForm={vm.studentForm}
        setStudentForm={vm.setStudentForm}
        modalError={vm.modalError}
        onSaveEdit={vm.handleSaveStudentUpdate}
      />

      <AdminModals
        viewingAdmin={vm.viewingAdmin}
        onCloseView={() => vm.setViewingAdmin(null)}
        editingAdmin={vm.editingAdmin}
        onCloseEdit={() => vm.setEditingAdmin(null)}
        adminForm={vm.adminForm}
        setAdminForm={vm.setAdminForm}
        onSaveEdit={vm.handleSaveAdminUpdate}
        assigningAdmin={vm.assigningAdmin}
        onCloseAssign={() => vm.setAssigningAdmin(null)}
        allEvents={vm.allEvents}
        selectedEventIds={vm.selectedEventIds}
        setSelectedEventIds={vm.setSelectedEventIds}
        onSaveAssign={vm.handleSaveAssignedEvents}
        modalError={vm.modalError}
      />
    </div>
  );
}

export default Users;
