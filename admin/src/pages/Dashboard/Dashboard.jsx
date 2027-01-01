import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays } from "@fortawesome/free-solid-svg-icons";

import "./Dashboard.css";
import { useDashboardData } from "./hooks/useDashboardData.js";
import DashboardStats from "./components/DashboardStats.jsx";
import CurrentEventPanel from "./components/CurrentEventPanel.jsx";
import UpcomingEventsPanel from "./components/UpcomingEventsPanel.jsx";
import EventHistoryPanel from "./components/EventHistoryPanel.jsx";
import DashboardSideColumn from "./components/DashboardSideColumn.jsx";

const Dashboard = () => {
  const navigate = useNavigate();
  const dashboard = useDashboardData();

  return (
    <div className="dashboard-page">
      {dashboard.eventsError && (
        <div className="dashboard-error-banner">{dashboard.eventsError}</div>
      )}

      <div className="dashboard-content">
        <header className="dashboard-welcome">
          <div>
            <p className="dashboard-eyebrow">
              {dashboard.isSystemAdmin ? "SYSTEM ADMINISTRATION" : "EVENT ADMINISTRATION"}
            </p>
            <h1>Welcome back{dashboard.displayName ? `, ${dashboard.displayName}` : ""}!</h1>
            <p>
              Monitor events, attendance, registrations, and important
              <br />
              system activities from one place.
            </p>
          </div>

          <div className="dashboard-date">
            <FontAwesomeIcon icon={faCalendarDays} />
            <span>
              {dashboard.today.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>
        </header>

        <DashboardStats
          summaryCards={dashboard.summaryCards}
          isSystemAdmin={dashboard.isSystemAdmin}
          pendingRegistrations={dashboard.pendingRegistrations}
          studentsRegisteredToday={dashboard.studentsRegisteredToday}
          academicTerm={dashboard.academicTerm}
          isSavingAcademicTerm={dashboard.isSavingAcademicTerm}
          academicTermFeedback={dashboard.academicTermFeedback}
          onSaveAcademicTerm={dashboard.handleSaveAcademicTerm}
        />

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">EVENT INFORMATION</p>
              <h2>Event Information</h2>
            </div>
          </div>

          <div className="event-dashboard-layout">
            <main className="event-main-column">
              <CurrentEventPanel
                currentEvent={dashboard.currentEvent}
                onViewAttendance={() => navigate("/attendance-reports")}
              />

              <UpcomingEventsPanel
                upcomingEvents={dashboard.upcomingEvents}
                isSystemAdmin={dashboard.isSystemAdmin}
                onViewAll={() => navigate("/events")}
              />

              <EventHistoryPanel eventHistory={dashboard.eventHistory} />
            </main>

            <DashboardSideColumn
              pendingActions={dashboard.pendingActions}
              recentActivities={dashboard.recentActivities}
              isSystemAdmin={dashboard.isSystemAdmin}
              onDismissPendingAction={dashboard.handleDismissPendingAction}
              onNavigate={navigate}
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
