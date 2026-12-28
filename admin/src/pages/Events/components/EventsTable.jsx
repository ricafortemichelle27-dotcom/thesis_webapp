import {
  FontAwesomeIcon,
  faCircleCheck,
  faXmark,
  faTrash,
  faPenToSquare,
  faEye,
  faFilePdf,
  faCalendarDays,
  faUserShield,
} from "../../../utils/icons.js";

/**
 * Renders the main events management table and row-level actions.
 */
function EventsTable({
  events,
  isLoadingEvents,
  isSystemAdmin,
  isEventAdmin,
  onViewPDF,
  onViewEvent,
  onApprove,
  onDeclineClick,
  onEditEvent,
  onDelete,
}) {
  const colSpan = isSystemAdmin ? 8 : 7;

  return (
    <div className="event-table-wrapper">
      <table className="event-table">
        <thead>
          <tr>
            <th>Event</th>
            {isSystemAdmin && <th>Event Admin</th>}
            <th>Eligible Participants</th>
            <th>Time Start-End</th>
            <th>Location</th>
            <th>Letter of Approval</th>
            <th>Certificate Template</th>
            {(isSystemAdmin || isEventAdmin) && <th>Actions</th>}
          </tr>
        </thead>

        <tbody>
          {isLoadingEvents ? (
            <tr>
              <td colSpan={colSpan} className="no-events">
                <div className="empty-state">
                  <div className="empty-icon">
                    <FontAwesomeIcon icon={faCalendarDays} />
                  </div>
                  <h3>Loading events...</h3>
                  <p>Please wait while the event list is being refreshed.</p>
                </div>
              </td>
            </tr>
          ) : events.length > 0 ? (
            events.map((event) => (
              <tr key={event.id}>
                <td>
                  <div className="event-name-cell">
                    <div className="event-icon">
                      <FontAwesomeIcon icon={faCalendarDays} />
                    </div>

                    <div>
                      <strong>{event.name}</strong>
                      <span>Event #{event.id}</span>
                      <span className={`status-badge ${event.status}`}>
                        {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                      </span>
                      {event.status === "declined" && event.decline_reason && (
                        <span className="status-detail">
                          Reason: {event.decline_reason}
                        </span>
                      )}
                    </div>
                  </div>
                </td>

                {isSystemAdmin && (
                  <td>
                    <div className="admin-cell">
                      <div className="admin-icon">
                        <FontAwesomeIcon icon={faUserShield} />
                      </div>
                      <span>{event.admin}</span>
                    </div>
                  </td>
                )}

                <td>
                  <div className="participant-details">
                    <strong>Department</strong>
                    <span>{event.department}</span>

                    <strong>Major/Program</strong>
                    <span>{event.majorProgram}</span>

                    <strong>Year Level</strong>
                    <span>{event.yearLevel}</span>
                  </div>
                </td>

                <td>
                  <div className="date-time">
                    <strong>{event.date}</strong>
                    <span>
                      {event.timeIn}
                      {" - "}
                      {event.timeOut}
                    </span>
                  </div>
                </td>

                <td>{event.location}</td>

                <td>
                  <button
                    type="button"
                    className="pdf-btn"
                    onClick={() => onViewPDF(event.letterOfApproval)}
                  >
                    <FontAwesomeIcon icon={faFilePdf} />
                    <span>View PDF</span>
                  </button>
                </td>

                <td>
                  <button
                    type="button"
                    className="pdf-btn"
                    onClick={() => onViewPDF(event.certificateTemplate)}
                  >
                    <FontAwesomeIcon icon={faFilePdf} />
                    <span>View PDF</span>
                  </button>
                </td>

                {(isSystemAdmin || isEventAdmin) && (
                  <td>
                    <div className="event-actions">
                      {!isEventAdmin && event.status !== "deleted" && (
                        <button
                          type="button"
                          className="view-btn"
                          aria-label="View Event"
                          title="View Event"
                          onClick={() => onViewEvent(event)}
                        >
                          <FontAwesomeIcon icon={faEye} />
                        </button>
                      )}

                      {isSystemAdmin && event.status === "pending" && (
                        <>
                          <button
                            type="button"
                            className="approve-btn review-action-btn"
                            aria-label="Approve Event"
                            title="Approve Event"
                            onClick={() => onApprove(event.id)}
                          >
                            <FontAwesomeIcon icon={faCircleCheck} />
                            <span>Approve</span>
                          </button>

                          <button
                            type="button"
                            className="delete-btn review-action-btn"
                            aria-label="Decline Event"
                            title="Decline Event"
                            onClick={() => onDeclineClick(event)}
                          >
                            <FontAwesomeIcon icon={faXmark} />
                            <span>Decline</span>
                          </button>
                        </>
                      )}

                      {isEventAdmin && (
                        <>
                          {(event.status === "pending" || event.status === "declined") && (
                            <>
                              <button
                                type="button"
                                className="view-btn"
                                aria-label="Edit Event"
                                title="Edit Event"
                                onClick={() => onEditEvent(event)}
                              >
                                <FontAwesomeIcon icon={faPenToSquare} />
                              </button>

                              <button
                                type="button"
                                className="delete-btn"
                                aria-label="Delete Event"
                                title="Delete Event"
                                onClick={() => onDelete(event.id)}
                              >
                                <FontAwesomeIcon icon={faTrash} />
                              </button>
                            </>
                          )}

                          {event.status === "approved" && (
                            <button
                              type="button"
                              className="view-btn"
                              aria-label="View Event"
                              title="View Event"
                              onClick={() => onViewEvent(event)}
                            >
                              <FontAwesomeIcon icon={faEye} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={colSpan} className="no-events">
                <div className="empty-state">
                  <div className="empty-icon">
                    <FontAwesomeIcon icon={faCalendarDays} />
                  </div>
                  <h3>No events found</h3>
                  <p>There are currently no events matching your search or filter.</p>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default EventsTable;
