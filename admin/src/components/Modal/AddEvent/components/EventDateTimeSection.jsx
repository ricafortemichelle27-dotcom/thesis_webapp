import {
    faCalendarDays,
    faLocationDot,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { toTimeInput, updateTimeInput } from "../utils/eventFormUtils.js";

/** Date, time window, and venue location inputs for AddEvent. */
function EventDateTimeSection({
    eventDate,
    onEventDateChange,
    startsHour,
    startsMinute,
    startsPeriod,
    setStartsHour,
    setStartsMinute,
    setStartsPeriod,
    endsHour,
    endsMinute,
    endsPeriod,
    setEndsHour,
    setEndsMinute,
    setEndsPeriod,
    location,
    onLocationChange,
}) {
    const startTimeValue = toTimeInput(startsHour, startsMinute, startsPeriod);
    const endTimeValue = toTimeInput(endsHour, endsMinute, endsPeriod);
    const hasInvalidTimeRange = Boolean(
        startTimeValue && endTimeValue && endTimeValue <= startTimeValue
    );

    return (
        <div className="add-event-section">
            <h3>Date and Time</h3>

            <div className="date-time-grid">
                <div className="form-group">
                    <label htmlFor="eventDate">
                        Event Date <span>*</span>
                    </label>

                    <div className="input-with-icon">
                        <FontAwesomeIcon icon={faCalendarDays} />

                        <input
                            id="eventDate"
                            type="date"
                            value={eventDate}
                            onChange={(e) => onEventDateChange(e.target.value)}
                        />
                    </div>
                </div>

                <div className="form-group event-time-group">
                    <label>
                        Event Time <span>*</span>
                    </label>

                    <div className="event-native-time-grid">
                        <div className="event-native-time-field">
                            <label
                                className="event-time-input-label"
                                htmlFor="event-start-time"
                            >
                                Start of the Event
                            </label>
                            <input
                                id="event-start-time"
                                type="time"
                                required
                                value={startTimeValue}
                                onChange={(e) =>
                                    updateTimeInput(
                                        e.target.value,
                                        setStartsHour,
                                        setStartsMinute,
                                        setStartsPeriod
                                    )
                                }
                            />
                        </div>
                        <div className="event-native-time-field">
                            <label
                                className="event-time-input-label"
                                htmlFor="event-end-time"
                            >
                                End of the Event
                            </label>
                            <input
                                id="event-end-time"
                                type="time"
                                required
                                min={startTimeValue || undefined}
                                value={endTimeValue}
                                onChange={(e) =>
                                    updateTimeInput(
                                        e.target.value,
                                        setEndsHour,
                                        setEndsMinute,
                                        setEndsPeriod
                                    )
                                }
                            />
                        </div>
                    </div>
                    {hasInvalidTimeRange && (
                        <small className="event-time-validation-error">
                            End time must be later than the start time.
                        </small>
                    )}
                </div>
            </div>

            <div className="form-group event-location-group">
                <label htmlFor="eventLocation">
                    Location <span>*</span>
                </label>

                <div className="input-with-icon">
                    <FontAwesomeIcon icon={faLocationDot} />

                    <input
                        id="eventLocation"
                        type="text"
                        placeholder="Enter event location"
                        value={location}
                        onChange={(e) => onLocationChange(e.target.value)}
                    />
                </div>
            </div>
        </div>
    );
}

export default EventDateTimeSection;
