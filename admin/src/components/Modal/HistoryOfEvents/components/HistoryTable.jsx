import {
    FontAwesomeIcon,
    faCalendarCheck,
    faLocationDot,
    faUserShield,
} from "../../../../utils/icons.js";

/** Read-only table displaying past events for System Admin and Event Admin history views. */
function HistoryTable({ filteredEvents, isSystemAdmin }) {
    return (
        <div className="history-table-wrapper">
            <table className="history-table">
                <thead>
                    <tr>
                        <th>Event</th>
                        {isSystemAdmin && <th>Event Admin</th>}
                        <th>Date</th>
                        <th>Time In</th>
                        <th>Time Out</th>
                        <th>Location</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    {filteredEvents.map((event) => (
                        <tr key={`history-${event.id}`}>
                            <td>
                                <div className="history-event-cell">
                                    <div className="history-event-icon">
                                        <FontAwesomeIcon icon={faCalendarCheck} />
                                    </div>

                                    <div>
                                        <strong>{event.name}</strong>
                                        <span>Event #{event.id}</span>
                                    </div>
                                </div>
                            </td>

                            {isSystemAdmin && (
                                <td>
                                    <div className="history-admin-cell">
                                        <FontAwesomeIcon icon={faUserShield} />
                                        <span>{event.admin}</span>
                                    </div>
                                </td>
                            )}

                            <td>{event.date}</td>
                            <td>{event.timeIn}</td>
                            <td>{event.timeOut}</td>

                            <td>
                                <div className="history-location-cell">
                                    <FontAwesomeIcon icon={faLocationDot} />
                                    <span>{event.location}</span>
                                </div>
                            </td>

                            <td>
                                <span className="history-status-badge">
                                    {event.status === "approved"
                                        ? "Completed"
                                        : event.status === "declined"
                                          ? "Declined"
                                          : "Expired (not approved)"}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default HistoryTable;
