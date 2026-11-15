
import { useEffect, useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";
import { fetchKioskEventById, normalizeKioskEvent } from "../../utils/api.js";

import "./EventAccess.css";

// TESTING MODE DISABLED
const ENABLE_EVENT_PREVIEW = false;

// Convert YYYY-MM-DD and time into a timestamp.
function toDateTime(date, time) {
  if (
    typeof date !== "string" ||
    typeof time !== "string"
  ) {
    return null;
  }

  const dateMatch = date.match(
    /^(\d{4})-(\d{2})-(\d{2})$/
  );

  const timeMatch = time.trim().match(
    /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i
  );

  if (!dateMatch || !timeMatch) {
    return null;
  }

  let hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const suffix = timeMatch[3]?.toUpperCase();

  if (
    minute > 59 ||
    (suffix
      ? hour < 1 || hour > 12
      : hour > 23)
  ) {
    return null;
  }

  if (suffix) {
    hour =
      (hour % 12) +
      (suffix === "PM" ? 12 : 0);
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);

  const result = new Date(
    year,
    month - 1,
    day,
    hour,
    minute
  );

  if (
    result.getFullYear() !== year ||
    result.getMonth() !== month - 1 ||
    result.getDate() !== day ||
    result.getHours() !== hour ||
    result.getMinutes() !== minute
  ) {
    return null;
  }

  return result.getTime();
}

function EventAccess() {
  const navigate = useNavigate();
  const location = useLocation();
  const { eventId } = useParams();

  const [event, setEvent] = useState(() =>
    location.state?.event ? normalizeKioskEvent(location.state.event) : null
  );

  useEffect(() => {
    if (!eventId) return;
    const controller = new AbortController();

    fetchKioskEventById(eventId, controller.signal)
      .then((fetchedEvent) => {
        if (fetchedEvent) setEvent(fetchedEvent);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [eventId]);

  const [now, setNow] = useState(
    () => Date.now()
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // EVENT SCHEDULE

  const date =
    event?.date ||
    event?.eventDate ||
    "";

  const attendanceStart = toDateTime(
    date,
    event?.attendanceStartTime
  );

  const attendanceEnd = toDateTime(
    date,
    event?.attendanceEndTime
  );

  const eventStart = toDateTime(
    date,
    event?.startTime
  );

  const eventEnd = toDateTime(
    date,
    event?.endTime
  );

  const lateCutoff = toDateTime(
    date,
    event?.lateCutoffTime
  );

  const validSchedule =
    [
      attendanceStart,
      attendanceEnd,
      eventStart,
      eventEnd,
      lateCutoff,
    ].every((value) => value !== null) &&
    attendanceStart < attendanceEnd &&
    attendanceEnd <= eventStart &&
    eventStart < eventEnd &&
    eventStart < lateCutoff &&
    lateCutoff <= eventEnd;

  // ATTENDANCE IN

  const regularOpen =
    validSchedule &&
    now >= attendanceStart &&
    now < attendanceEnd;

  // LATE ATTENDANCE IN

  const lateOpen =
    validSchedule &&
    now >= eventStart &&
    now < lateCutoff;

  const attendanceOpen =
    regularOpen || lateOpen;

  // ATTENDANCE OUT

  const checkoutOpen =
    validSchedule &&
    now >= eventEnd;

  // VIEW EVENT

  const scheduledViewOpen =
    validSchedule &&
    now >= eventStart &&
    now < eventEnd;

  const viewOpen =
    Boolean(event) &&
    (ENABLE_EVENT_PREVIEW || scheduledViewOpen);

  // DISPLAY INFORMATION

  const eventName =
    event?.name ||
    event?.title ||
    "";

  const eventImage =
    event?.imageUrl ||
    event?.image ||
    event?.poster ||
    event?.posterUrl ||
    event?.thumbnail ||
    event?.thumbnailUrl ||
    "";

  const eventVenue =
    event?.venue ||
    event?.location ||
    event?.place ||
    "";

  const eventDate =
    event?.date ||
    event?.eventDate ||
    "";

  const eventTime =
    event?.time ||
    (event?.startTime && event?.endTime
      ? `${event.startTime} - ${event.endTime}`
      : event?.startTime || "");

  const attendanceLabel = lateOpen
    ? "Late Attendance"
    : "Attendance In";

  const attendanceHint = regularOpen
    ? "Scan your fingerprint to check in"
    : lateOpen
      ? "Late check-in: scan your fingerprint"
      : "Attendance is currently unavailable";

  // NAVIGATION

  const goBack = () => {
    navigate("/events");
  };

  const handleAttendanceIn = () => {
    if (
      !attendanceOpen ||
      !event ||
      !eventId
    ) {
      return;
    }

    navigate(`/events/${eventId}/scan`, {
      state: {
        event,
        attendanceMode: lateOpen
          ? "late-in"
          : "in",
        source: "event-access",
      },
    });
  };

  const handleAttendanceOut = () => {
    if (
      !checkoutOpen ||
      !event ||
      !eventId
    ) {
      return;
    }

    navigate(`/events/${eventId}/scan`, {
      state: {
        event,
        attendanceMode: "out",
        source: "event-access",
      },
    });
  };

  const handleViewEvent = () => {
    if (
      !viewOpen ||
      !eventId ||
      !event
    ) {
      return;
    }

    navigate(`/events/${eventId}`, {
      state: { event },
    });
  };

  return (
    <div className="event-access-app">
      <div
        className="event-access-background"
        style={{
          backgroundImage: `url(${backgroundImage})`,
        }}
      />

      <div className="event-access-background-overlay" />

      <div className="event-access-page">
        <header className="event-access-header">
          <button
            type="button"
            className="event-access-back"
            aria-label="Go back to events"
            onClick={goBack}
          >
            <i className="fa-solid fa-arrow-left" />
          </button>

          <div className="event-access-school">
            <img
              src={wisLogo}
              alt="Westmead International School"
            />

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
                  <div
                    className="event-access-empty-message"
                    role="status"
                  >
                    <i className="fa-regular fa-calendar" />

                    <p>
                      No event selected. Event information
                      will appear once an event is published
                      by the Event Admin.
                    </p>
                  </div>
                )}

                {event && !validSchedule && (
                  <div
                    className="event-access-empty-message"
                    role="status"
                  >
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
                  onClick={handleAttendanceIn}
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
                  onClick={handleViewEvent}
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
                  onClick={handleAttendanceOut}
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
        </main>
      </div>
    </div>
  );
}

export default EventAccess;
