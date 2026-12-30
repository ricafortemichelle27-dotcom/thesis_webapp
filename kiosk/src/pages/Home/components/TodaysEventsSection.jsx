import { getHomeEventImage, getHomeEventTime } from "../utils/homeMappers.js";

/**
 * Displays the currently live "Happening Now" event at the top of the kiosk Home screen.
 */
function TodaysEventsSection({ happeningNowEvent, onOpenEvent }) {
  const image = happeningNowEvent ? getHomeEventImage(happeningNowEvent) : "";
  const time = happeningNowEvent ? getHomeEventTime(happeningNowEvent) : "";

  return (
    <section className="home-section today-section">
      <div className="home-section-heading">
        <span className="section-accent" />
        <h2>HAPPENING NOW</h2>
      </div>

      {happeningNowEvent ? (
        <button
          type="button"
          className="today-event-card"
          onClick={() => onOpenEvent(happeningNowEvent)}
        >
          {image ? (
            <img
              className="today-event-background-image"
              src={image}
              alt={happeningNowEvent.name || happeningNowEvent.title || "Happening Now Event"}
            />
          ) : (
            <div className="today-event-image-placeholder">
              <i className="fa-regular fa-calendar-check" />
            </div>
          )}

          <div className="today-event-gradient" />

          <div className="today-event-badge is-live">
            <span className="happening-now-dot" aria-hidden="true" />
            <span>Happening Now</span>
          </div>

          <div className="today-event-arrow">
            <i className="fa-solid fa-chevron-right" />
          </div>

          <div className="today-event-overlay-information">
            <h3>{happeningNowEvent.name || happeningNowEvent.title || "School Event"}</h3>

            <div className="today-event-overlay-meta">
              {(happeningNowEvent.venue || happeningNowEvent.location) && (
                <div>
                  <i className="fa-solid fa-location-dot" />
                  <span>{happeningNowEvent.venue || happeningNowEvent.location}</span>
                </div>
              )}

              {time && (
                <div>
                  <i className="fa-regular fa-clock" />
                  <span>{time}</span>
                </div>
              )}
            </div>
          </div>
        </button>
      ) : (
        <div className="today-event-empty" role="status">
          <div className="today-empty-icon">
            <i className="fa-regular fa-calendar-check" />
          </div>

          <div className="today-empty-information">
            <h3>No Event Happening Right Now</h3>
            <p>Browse the events below to explore upcoming campus activities.</p>
          </div>
        </div>
      )}
    </section>
  );
}

export default TodaysEventsSection;
