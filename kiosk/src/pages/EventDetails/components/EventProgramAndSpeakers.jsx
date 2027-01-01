import { firstAvailable } from "../utils/eventMediaHelpers.js";

/**
 * Renders guest speakers stacked vertically with large photos and descriptions underneath,
 * followed by Program Flow when configured.
 */
function EventProgramAndSpeakers({ speakers, program, guestLabel = "Guest Speakers" }) {
  return (
    <>
      <section className="event-details-block event-details-speakers-section">
        {speakers.length > 0 ? (
          <div className="event-details-speaker-list">
            {speakers.map((speaker, index) => {
              const name =
                typeof speaker === "string"
                  ? speaker
                  : firstAvailable(speaker?.name, speaker?.fullName) || `${guestLabel} ${index + 1}`;
              const photo =
                typeof speaker === "object"
                  ? firstAvailable(speaker?.photo, speaker?.imageUrl, speaker?.image)
                  : "";
              const role =
                typeof speaker === "object"
                  ? firstAvailable(speaker?.position, speaker?.role, speaker?.organization)
                  : "";
              const description =
                typeof speaker === "object"
                  ? firstAvailable(speaker?.topic, speaker?.description)
                  : "";

              return (
                <article className="event-details-speaker" key={`${name}-${index}`}>
                  <div className="event-details-speaker-media">
                    {photo ? (
                      <img src={photo} alt={name} />
                    ) : (
                      <span className="event-details-speaker-placeholder" aria-hidden="true">
                        <i className="fa-solid fa-user" />
                      </span>
                    )}
                  </div>

                  <div className="event-details-speaker-info">
                    <strong>{name}</strong>
                    {role && <small>{role}</small>}
                    {description && (
                      <p className="event-details-speaker-desc">{description}</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="event-details-muted">
            No {guestLabel.toLowerCase()} listed for this event.
          </p>
        )}
      </section>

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
