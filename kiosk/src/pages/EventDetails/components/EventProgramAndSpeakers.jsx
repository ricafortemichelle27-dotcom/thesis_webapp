import { firstAvailable } from "../utils/eventMediaHelpers.js";

/**
 * Renders the About, Guest Speakers, and Program Flow informational blocks.
 */
function EventProgramAndSpeakers({ event, speakers, program }) {
  return (
    <>
      <section className="event-details-block">
        <h2><i className="fa-solid fa-circle-info" /> About the Event</h2>
        <p>
          {firstAvailable(event.description, event.about, event.overview) ||
            "Event description will appear once provided by the Event Admin."}
        </p>
        {event.eligibility && (
          <p className="event-details-secondary-copy">
            <strong>Eligibility:</strong> {event.eligibility}
          </p>
        )}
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

      <section className="event-details-block">
        <h2><i className="fa-solid fa-list-ol" /> Program Flow</h2>
        {program.length ? (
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
        ) : (
          <p className="event-details-muted">
            The program flow will appear once the Event Admin adds the activities.
          </p>
        )}
      </section>
    </>
  );
}

export default EventProgramAndSpeakers;
