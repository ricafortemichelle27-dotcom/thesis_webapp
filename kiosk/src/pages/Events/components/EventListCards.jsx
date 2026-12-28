import {
  getEventImage,
  getEventName,
  getEventTime,
  getEventVenue,
} from "../utils/eventFilters.js";

/**
 * Renders a kiosk event card for either Today's Events or Upcoming Events sections.
 */
export function KioskEventCard({ event, isToday, onSelect }) {
  const image = getEventImage(event);
  const venue = getEventVenue(event);
  const time = getEventTime(event);

  if (isToday) {
    return (
      <button
        type="button"
        className={`today-event-card ${image ? "today-event-card-has-image" : ""}`}
        onClick={() => onSelect(event)}
      >
        {image && (
          <>
            <img src={image} alt="" className="today-event-card-image" />
            <div className="today-event-card-gradient" />
          </>
        )}

        <div className="today-event-badge">
          <i className="fa-regular fa-calendar-check" />
          <span>Today's Event</span>
        </div>

        <div className="today-event-info">
          <div className="today-event-main-info">
            <h3>{getEventName(event)}</h3>

            {venue && (
              <div className="today-event-meta">
                <i className="fa-solid fa-location-dot" />
                <span>{venue}</span>
              </div>
            )}

            {time && (
              <div className="today-event-meta">
                <i className="fa-regular fa-clock" />
                <span>{time}</span>
              </div>
            )}
          </div>

          <span className="today-event-arrow">
            <i className="fa-solid fa-chevron-right" />
          </span>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      className="events-card"
      onClick={() => onSelect(event)}
    >
      {image && (
        <>
          <img src={image} alt="" className="events-card-image" />
          <div className="events-card-image-overlay" />
        </>
      )}

      <div
        className={`events-card-content ${
          image ? "events-card-content-with-image" : ""
        }`}
      >
        <span className="events-card-title">{getEventName(event)}</span>

        {venue && (
          <span className="events-card-meta">
            <i className="fa-solid fa-location-dot" />
            {venue}
          </span>
        )}

        {time && (
          <span className="events-card-meta">
            <i className="fa-regular fa-clock" />
            {time}
          </span>
        )}
      </div>
    </button>
  );
}

/**
 * Renders an empty placeholder card when no events exist in a schedule section.
 */
export function EventsEmptyState({ type }) {
  return (
    <div className="events-empty-state" role="status">
      <div className="events-empty-icon">
        <i className="fa-regular fa-calendar" />
      </div>

      <h3>
        {type === "today" ? "No Events Today" : "No Upcoming Events"}
      </h3>

      <p>
        Events will appear here once published
        by the Event Admin.
      </p>
    </div>
  );
}
