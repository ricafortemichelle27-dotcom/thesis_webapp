import { useRef } from "react";
import { getHomeEventImage, getHomeEventTime } from "../utils/homeMappers.js";

function formatShortDate(dateValue, todayDate) {
  if (!dateValue) return "";
  if (dateValue === todayDate) return "Today";
  const match = String(dateValue).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return String(dateValue);
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * Horizontal eBooks-style slidable shelf of approved school events.
 */
function EventsShelfSection({ events, todayDate, onOpenEvent }) {
  const trackRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

  const handlePointerDown = (event) => {
    if (event.pointerType === "touch") return;
    const track = trackRef.current;
    if (!track) return;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      scrollLeft: track.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (event) => {
    if (event.pointerType === "touch" || !dragRef.current.active) return;
    const track = trackRef.current;
    if (!track) return;
    const dx = event.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragRef.current.moved = true;
    }
    track.scrollLeft = dragRef.current.scrollLeft - dx;
  };

  const handlePointerEnd = () => {
    dragRef.current.active = false;
  };

  const handleCardClick = (item) => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    onOpenEvent(item);
  };

  return (
    <section className="home-section events-shelf-section">
      <div className="home-section-heading events-shelf-heading">
        <div className="events-shelf-heading-left">
          <span className="section-accent" />
          <h2>EVENTS</h2>
        </div>

        {events.length > 1 && (
          <span className="events-shelf-swipe-hint">
            Swipe <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </span>
        )}
      </div>

      {events.length > 0 ? (
        <div
          ref={trackRef}
          className="events-shelf-track"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          {events.map((event) => {
            const image = getHomeEventImage(event);
            const time = getHomeEventTime(event);
            const dateBadge = formatShortDate(event.date || event.eventDate, todayDate);
            const venue = event.venue || event.location || "";
            const title = event.name || event.title || "School Event";

            return (
              <button
                key={event.id}
                type="button"
                className="events-shelf-card"
                onClick={() => handleCardClick(event)}
              >
                <div className="events-shelf-cover">
                  {image ? (
                    <img src={image} alt={title} draggable={false} />
                  ) : (
                    <div className="events-shelf-cover-placeholder">
                      <i className="fa-regular fa-calendar-check" />
                    </div>
                  )}

                  {dateBadge && (
                    <span
                      className={`events-shelf-badge ${dateBadge === "Today" ? "is-today" : ""}`}
                    >
                      {dateBadge}
                    </span>
                  )}
                </div>

                <div className="events-shelf-meta">
                  <h3>{title}</h3>
                  {time && (
                    <span className="events-shelf-detail">
                      <i className="fa-regular fa-clock" /> {time}
                    </span>
                  )}
                  {venue && (
                    <span className="events-shelf-detail">
                      <i className="fa-solid fa-location-dot" /> {venue}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="events-shelf-empty" role="status">
          No upcoming events scheduled.
        </div>
      )}
    </section>
  );
}

export default EventsShelfSection;
