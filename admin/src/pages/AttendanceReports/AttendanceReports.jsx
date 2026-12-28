import "./AttendanceReports.css";
import DownloadAttendance from "../../components/Modal/DownloadAttendance/DownloadAttendance.jsx";
import { useAttendanceReports } from "./hooks/useAttendanceReports.js";
import AttendanceSummaryCards from "./components/AttendanceSummaryCards.jsx";
import AttendanceReportsTable from "./components/AttendanceReportsTable.jsx";
import AttendanceMobileList from "./components/AttendanceMobileList.jsx";

function Attendance() {
  const {
    selectedReport,
    attendanceRecords,
    isLoading,
    loadError,
    isSystemAdmin,
    isEventAdmin,
    canAccess,
    summary,
    openPreview,
    closePreview,
  } = useAttendanceReports();

  if (!canAccess) {
    return (
      <div className="attendance-page">
        <div className="access-denied">
          <h2>Access Denied</h2>

          <p>
            You do not have permission to access
            Attendance Reports.
          </p>

          <p>
            Please contact your administrator if you
            need access.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="attendance-page">
      <AttendanceSummaryCards summary={summary} isEventAdmin={isEventAdmin} />

      <section className="reports-section">
        <div className="reports-section-header">
          <div>
            <h2>Event Attendance Records</h2>
            <p>Latest attendance reports are displayed first.</p>
          </div>

          <div className="records-indicator">
            <span className="indicator-dot"></span>
            {summary.totalEvents} Reports Available
          </div>
        </div>

        <AttendanceReportsTable
          records={attendanceRecords}
          isSystemAdmin={isSystemAdmin}
          isLoading={isLoading}
          loadError={loadError}
          onOpenPreview={openPreview}
        />

        <AttendanceMobileList
          records={attendanceRecords}
          isSystemAdmin={isSystemAdmin}
          onOpenPreview={openPreview}
        />

        <div className="reports-footer">
          <span>
            Showing {summary.totalEvents} attendance records
          </span>

          <span className="latest-note">
            Newest records appear first
          </span>
        </div>
      </section>

      <DownloadAttendance report={selectedReport} onClose={closePreview} />
    </div>
  );
}

export default Attendance;
