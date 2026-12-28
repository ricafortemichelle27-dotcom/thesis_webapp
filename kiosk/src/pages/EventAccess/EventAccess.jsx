import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";
import { useEventAccess } from "./hooks/useEventAccess.js";
import EventAccessCard from "./components/EventAccessCard.jsx";
import "./EventAccess.css";

function EventAccess() {
  const vm = useEventAccess();

  return (
    <div className="event-access-app">
      <div
        className="event-access-background"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />

      <div className="event-access-background-overlay" />

      <div className="event-access-page">
        <header className="event-access-header">
          <button
            type="button"
            className="event-access-back"
            aria-label="Go back to events"
            onClick={vm.goBack}
          >
            <i className="fa-solid fa-arrow-left" />
          </button>

          <div className="event-access-school">
            <img src={wisLogo} alt="Westmead International School" />
            <div>
              <h2>WESTMEAD</h2>
              <span>INTERNATIONAL SCHOOL</span>
            </div>
          </div>

          <div className="event-access-header-spacer" />
        </header>

        <main className="event-access-content">
          <div className="event-access-title">
            <h1>EVENT</h1>
            <div className="event-access-title-line" />
          </div>

          <EventAccessCard
            event={vm.event}
            eventName={vm.eventName}
            eventImage={vm.eventImage}
            eventVenue={vm.eventVenue}
            eventDate={vm.eventDate}
            eventTime={vm.eventTime}
            attendanceLabel={vm.attendanceLabel}
            attendanceHint={vm.attendanceHint}
            validSchedule={vm.validSchedule}
            attendanceOpen={vm.attendanceOpen}
            checkoutOpen={vm.checkoutOpen}
            viewOpen={vm.viewOpen}
            onAttendanceIn={vm.handleAttendanceIn}
            onAttendanceOut={vm.handleAttendanceOut}
            onViewEvent={vm.handleViewEvent}
          />
        </main>
      </div>
    </div>
  );
}

export default EventAccess;
