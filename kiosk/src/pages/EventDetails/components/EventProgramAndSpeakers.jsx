import { firstAvailable } from "../utils/eventMediaHelpers.js";

/**
 * Renders the Event Schedule summary, Guest Speakers, and Program Flow blocks.
 */
function EventProgramAndSpeakers({ event, speakers, program }) {
  const timeRange = firstAvailable(
    event.time,
    event.startTime && event.endTime ? `${event.startTime} – ${event.endTime}` : event.startTime
  );

  return (
    <>
      <section className="event-details-block">
        <h2><i className="fa-solid fa-calendar-day" /> Event Schedule</h2>
        <div className="event-details-schedule-grid">
          {event.date && (
            <div className="event-details-info-chip">
              <i className="fa-regular fa-calendar" />
              <div>
                <small>Date</small>
                <strong>{event.date}</strong>
              </div>
            </div>
          )}
          {timeRange && (
            <div className="event-details-info-chip">
              <i className="fa-regular fa-clock" />
              <div>
                <small>Time</small>
                <strong>{timeRange}</strong>
              </div>
            </div>
          )}
          {event.venue && (
            <div className="event-details-info-chip is-wide">
              <i className="fa-solid fa-location-dot" />
              <div>
                <small>Venue</small>
                <strong>{event.venue}</strong>
              </div>
            </div>
          )}
        </div>
        <p className="event-details-secondary-copy event-details-checkout-note">
          <i className="fa-solid fa-fingerprint" /> Time OUT opens 30 mins before scheduled end.
        </p>
      </section>

      {speakers.length > 0 && (
        <section className="event-details-block">
          <h2><i className="fa-solid fa-microphone" /> Guest Speakers</h2>
          <div className="event-details-speaker-list">
            {speakers.map((speaker, index) => {
              const name =
                typeof speaker === "string"
                  ? speaker
                  : firstAvailable(speaker?.name, speaker?.fullName) || "Speaker";
              const photo =
                typeof speaker === "object"
                  ? firstAvailable(speaker?.photo, speaker?.imageUrl, speaker?.image)
                  : "";
              return (
                <div className="event-details-speaker" key={`${name}-${index}`}>
                  {photo ? (
                    <img src={photo} alt="" />
                  ) : (
                    <span className="event-details-speaker-placeholder">
                      <i className="fa-solid fa-user" />
                    </span>
                  )}
                  <div>
                    <strong>{name}</strong>
                    {typeof speaker === "object" && (
                      <>
                        <small>
                          {firstAvailable(speaker?.position, speaker?.role, speaker?.organization)}
                        </small>
                        {speaker?.topic && <p>{speaker.topic}</p>}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {program.length > 0 && (
        <section className="event-details-block">
          <h2><i className="fa-solid fa-list-ol" /> Program Flow</h2>
          <ol className="event-details-program">
            {program.map((entry, index) => {
              const label =
                typeof entry === "string"
                  ? entry
                  : firstAvailable(entry?.activity, entry?.title, entry?.name, entry?.description) ||
                    "Program activity";
              const time =
                typeof entry === "object"
                  ? firstAvailable(entry?.time, entry?.startTime)
                  : "";
              return (
                <li key={`${index}-${label}`}>
                  <span className="event-details-program-marker" />
                  <div>
                    {time && <small>{time}</small>}
                    <strong>{label}</strong>
                    {typeof entry === "object" && entry?.speaker && <p>{entry.speaker}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </>
  );
}

export default EventProgramAndSpeakers;
