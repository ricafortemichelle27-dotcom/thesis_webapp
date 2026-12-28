/**
 * Renders the event hero poster, schedule details, and attendance/view action buttons.
 */
function EventAccessCard({
  event,
  eventName,
  eventImage,
  eventVenue,
  eventDate,
  eventTime,
  attendanceLabel,
  attendanceHint,
  validSchedule,
  attendanceOpen,
  checkoutOpen,
  viewOpen,
  onAttendanceIn,
  onAttendanceOut,
  onViewEvent,
}) {
  return (
    <section className="event-access-card">
      {/* EVENT THUMBNAIL */}
      <div className="event-access-image-container">
        {eventImage ? (
          <img
            className="event-access-image"
            src={eventImage}
            alt={eventName || "Event thumbnail"}
          />
        ) : (
          <div className="event-access-image-placeholder">
            <i className="fa-regular fa-calendar-check" />
          </div>
        )}

        <div className="event-access-image-gradient" />

        <div className="event-access-image-label">
          <i className="fa-regular fa-calendar-check" />
          <span>Event</span>
        </div>

        {eventName && (
          <div className="event-access-image-title">
            <h2>{eventName}</h2>
          </div>
        )}
      </div>

      {/* EVENT INFORMATION */}
      <div className="event-access-information">
        <div className="event-access-information-title">
          <span />
          <h3>EVENT INFORMATION</h3>
        </div>

        <div className="event-access-details">
          {eventDate && (
            <div className="event-access-detail">
              <div className="event-access-detail-icon">
                <i className="fa-regular fa-calendar" />
              </div>

              <div className="event-access-detail-text">
                <span>Date</span>
                <strong>{eventDate}</strong>
              </div>
            </div>
          )}

          {eventTime && (
            <div className="event-access-detail">
              <div className="event-access-detail-icon">
                <i className="fa-regular fa-clock" />
              </div>

              <div className="event-access-detail-text">
                <span>Time</span>
                <strong>{eventTime}</strong>
              </div>
            </div>
          )}

          {eventVenue && (
            <div className="event-access-detail">
              <div className="event-access-detail-icon">
                <i className="fa-solid fa-location-dot" />
              </div>

              <div className="event-access-detail-text">
                <span>Venue</span>
                <strong>{eventVenue}</strong>
              </div>
            </div>
          )}

          {!event && (
            <div className="event-access-empty-message" role="status">
              <i className="fa-regular fa-calendar" />
              <p>
                No event selected. Event information
                will appear once an event is published
                by the Event Admin.
              </p>
            </div>
          )}

          {event && !validSchedule && (
            <div className="event-access-empty-message" role="status">
              <i className="fa-regular fa-clock" />
              <p>
                Event schedule is not configured yet.
                Attendance and View Event will be
                available according to the schedule
                provided by the Event Admin.
              </p>
            </div>
          )}
        </div>

        {/* ACTION BUTTONS */}
        <div className="event-access-actions">
          <button
            type="button"
            className="event-access-button attendance-in-button"
            onClick={onAttendanceIn}
            disabled={!attendanceOpen}
            aria-disabled={!attendanceOpen}
          >
            <span className="event-access-button-icon">
              <i className="fa-solid fa-fingerprint" />
            </span>

            <span className="event-access-button-text">
              <strong>{attendanceLabel}</strong>
              <small>{attendanceHint}</small>
            </span>

            <i className="fa-solid fa-arrow-right event-access-button-arrow" />
          </button>

          <button
            type="button"
            className="event-access-button view-event-button"
            onClick={onViewEvent}
            disabled={!viewOpen}
            aria-disabled={!viewOpen}
          >
            <span className="event-access-button-icon">
              <i className="fa-regular fa-calendar-check" />
            </span>

            <span className="event-access-button-text">
              <strong>View Event</strong>
              <small>
                {viewOpen
                  ? "See complete event information"
                  : "Available when the event starts"}
              </small>
            </span>

            <i className="fa-solid fa-arrow-right event-access-button-arrow" />
          </button>

          <button
            type="button"
            className="event-access-button attendance-out-button"
            onClick={onAttendanceOut}
            disabled={!checkoutOpen}
            aria-disabled={!checkoutOpen}
          >
            <span className="event-access-button-icon">
              <i className="fa-solid fa-fingerprint" />
            </span>

            <span className="event-access-button-text">
              <strong>Attendance OUT</strong>
              <small>
                {checkoutOpen
                  ? "Scan your fingerprint to check out"
                  : "Available automatically when the event ends"}
              </small>
            </span>

            <i className="fa-solid fa-arrow-right event-access-button-arrow" />
          </button>
        </div>
      </div>
    </section>
  );
}

export default EventAccessCard;
