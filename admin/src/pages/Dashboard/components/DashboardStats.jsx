import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUserClock, faUserPlus } from "@fortawesome/free-solid-svg-icons";
import AcademicTermCard from "./AcademicTermCard.jsx";

/**
 * Renders top summary statistic cards, the School Year & Semester card,
 * and system-admin registration overview cards.
 */
function DashboardStats({
  summaryCards,
  isSystemAdmin,
  pendingRegistrations,
  studentsRegisteredToday,
  academicTerm,
  isSavingAcademicTerm,
  academicTermFeedback,
  onSaveAcademicTerm,
}) {
  return (
    <>
      <section
        className={`dashboard-summary ${isSystemAdmin ? "is-system-admin" : "is-event-admin"}`}
      >
        {summaryCards.map((card) => (
          <div className="summary-card" key={card.label}>
            <div className="summary-icon"><FontAwesomeIcon icon={card.icon} /></div>
            <div className="summary-details">
              <span>{card.label}</span>
              <strong>{card.value.toLocaleString()}</strong>
            </div>
          </div>
        ))}

        <AcademicTermCard
          term={academicTerm}
          isSystemAdmin={isSystemAdmin}
          isSaving={isSavingAcademicTerm}
          feedback={academicTermFeedback}
          onSave={onSaveAcademicTerm}
        />
      </section>

      {isSystemAdmin && (
        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">REGISTRATION OVERVIEW</p>
              <h2>Registration Information</h2>
            </div>
          </div>

          <div className="registration-cards">
            <div className="registration-info-card">
              <div className="registration-info-icon"><FontAwesomeIcon icon={faUserClock} /></div>
              <div>
                <span>Pending Approvals</span>
                <strong>{pendingRegistrations}</strong>
                <small>Registrations waiting for review</small>
              </div>
            </div>

            <div className="registration-info-card">
              <div className="registration-info-icon"><FontAwesomeIcon icon={faUserPlus} /></div>
              <div>
                <span>Students Registered Today</span>
                <strong>{studentsRegisteredToday}</strong>
                <small>New student registrations today</small>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default DashboardStats;
