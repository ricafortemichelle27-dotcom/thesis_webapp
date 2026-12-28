import { getHomeEventImage, getHomeEventTime } from "../utils/homeMappers.js";

/**
 * Displays today's approved events on the kiosk home screen.
 */
function TodaysEventsSection({ todaysEvents, onOpenEventAccess }) {
  return (
    <section className="home-section today-section">
      <div className="home-section-heading">
        <span className="section-accent" />
        <h2>TODAY'S EVENT</h2>
      </div>

      {todaysEvents.length > 0 ? (
        <div className="today-events-list">
          {todaysEvents.map((event) => {
            const image = getHomeEventImage(event);
            const time = getHomeEventTime(event);

            return (
              <button
                key={event.id}
                type="button"
                className="today-event-card"
                onClick={() => onOpenEventAccess(event)}
              >
                {image ? (
                  <img
                    className="today-event-background-image"
                    src={image}
                    alt=""
                  />
                ) : (
                  <div className="today-event-image-placeholder">
                    <i className="fa-regular fa-calendar-check" />
                  </div>
                )}

                <div className="today-event-gradient" />

                <div className="today-event-badge">
                  <i className="fa-regular fa-calendar-check" />
                  <span>Today's Event</span>
                </div>

                <div className="today-event-arrow">
                  <i className="fa-solid fa-chevron-right" />
                </div>

                <div className="today-event-overlay-information">
                  <h3>{event.name || event.title || "School Event"}</h3>

                  <div className="today-event-overlay-meta">
                    {(event.venue || event.location) && (
                      <div>
                        <i className="fa-solid fa-location-dot" />
                        <span>{event.venue || event.location}</span>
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
            );
          })}
        </div>
      ) : (
        <div className="today-event-empty" role="status">
          <div className="today-empty-icon">
            <i className="fa-regular fa-calendar-check" />
          </div>

          <div className="today-empty-information">
            <h3>No Event Available Today</h3>
            <p>
              Today's scheduled school event will
              appear here once published by the
              Event Admin.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export default TodaysEventsSection;
