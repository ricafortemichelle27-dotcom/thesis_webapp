import { formatDisplayDate, formatDisplayTime } from "../utils/eventViewFormatters.js";

/** Display core date, time, and location fields inside ViewEvent. */
function EventInfoSection({ event }) {
    return (
        <section className="view-event-section">
            <div className="view-event-section-heading">
                <h2>Event Information</h2>
                <p>Required information for this event.</p>
            </div>

            <div className="view-event-info-grid">
                <div className="view-event-info-item">
                    <span>Event Date</span>
                    <strong>{formatDisplayDate(event.eventDate || event.event_date)}</strong>
                </div>

                <div className="view-event-info-item">
                    <span>Event Time</span>
                    <strong>
                        {formatDisplayTime(event.timeStart || event.time_start)}
                        {" - "}
                        {formatDisplayTime(event.timeEnd || event.time_end)}
                    </strong>
                </div>

                <div className="view-event-info-item view-event-location-item">
                    <span>Location</span>
                    <strong>
                        {event.location || event.venue || event.event_location || "Not specified"}
                    </strong>
                </div>

                <div className="view-event-info-item">
                    <span>Event Type</span>
                    <strong>
                        {Boolean(Number(event.is_seminar ?? event.isSeminar ?? 0))
                            ? "Seminar (Certificates enabled)"
                            : "Non-seminar (No certificates)"}
                    </strong>
                </div>
            </div>
        </section>
    );
}

export default EventInfoSection;
