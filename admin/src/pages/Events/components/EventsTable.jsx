import { useEffect, useState } from "react";
import {
  FontAwesomeIcon,
  faCircleCheck,
  faXmark,
  faTrash,
  faPenToSquare,
  faCalendarDays,
  faUserShield,
} from "../../../utils/icons.js";
import EligibleParticipantsCell from "./EligibleParticipantsCell.jsx";
import PdfPreviewCell from "./PdfPreviewCell.jsx";

/**
 * Renders the main events management table and row-level actions.
 */
function EventsTable({
  activeTab,
  events,
  highlightedEventIds,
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
  const [pinnedPopoverKey, setPinnedPopoverKey] = useState(null);

  const togglePin = (key) => {
    setPinnedPopoverKey((prev) => (prev === key ? null : key));
  };
  const closePin = () => setPinnedPopoverKey(null);

  useEffect(() => {
    if (pinnedPopoverKey === null) {
      return undefined;
    }

    const handleDocumentClick = () => setPinnedPopoverKey(null);
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setPinnedPopoverKey(null);
      }
    };

    document.addEventListener("click", handleDocumentClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [pinnedPopoverKey]);

  return (
    <div className="event-table-wrapper">
      <table className={`event-table ${isSystemAdmin ? "is-system-admin" : "is-event-admin"}`}>
        <colgroup>
          <col className="col-event" />
          {isSystemAdmin && <col className="col-admin" />}
          <col className="col-participants" />
          <col className="col-datetime" />
          <col className="col-location" />
          <col className="col-approval" />
          <col className="col-certificate" />
          {(isSystemAdmin || isEventAdmin) && <col className="col-actions" />}
        </colgroup>
        <thead>
          <tr>
            <th>Event</th>
            {isSystemAdmin && <th>Event Admin</th>}
            <th className="cell-center">Eligible Participants</th>
            <th className="cell-center">Time Start-End</th>
            <th className="cell-center">Location</th>
            <th className="cell-center">Letter of Approval</th>
            <th className="cell-center">Certificate Template</th>
            {(isSystemAdmin || isEventAdmin) && <th className="cell-center">Actions</th>}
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
            events.map((event) => {
              const canViewEvent =
                (!isEventAdmin && event.status !== "deleted") ||
                (isEventAdmin && event.status === "approved");
              const hasSystemAdminReviewActions = isSystemAdmin && event.status === "pending";
              const hasEventAdminEditActions =
                isEventAdmin && (event.status === "pending" || event.status === "declined");
              const hasActions = hasSystemAdminReviewActions || hasEventAdminEditActions;

              return (
                <tr
                  key={event.id}
                  data-event-id={event.id}
                  className={
                    highlightedEventIds?.has(Number(event.id))
                      ? "is-notification-highlighted"
                      : undefined
                  }
                >
                  <td>
                    <div className="event-name-cell">
                      <div className="event-icon">
                        <FontAwesomeIcon icon={faCalendarDays} />
                      </div>

                      <div>
                        <strong>{event.name}</strong>
                        <div className="event-meta-row">
                          <span className="event-id-label">Event #{event.id}</span>
                          {canViewEvent && (
                            <button
                              type="button"
                              className="event-view-pill"
                              aria-label={`View ${event.name}`}
                              title="View Event"
                              onClick={() => onViewEvent(event)}
                            >
                              View
                            </button>
                          )}
                        </div>
                        {(activeTab === "all" || event.isSeminar) && (
                          <div className="event-badges-row">
                            {activeTab === "all" && (
                              <span className={`status-badge ${event.status}`}>
                                {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                              </span>
                            )}
                            {event.isSeminar && (
                              <span className="event-type-badge seminar">Seminar</span>
                            )}
                          </div>
                        )}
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

                <td className="cell-center">
                  <EligibleParticipantsCell
                    event={event}
                    isPinned={pinnedPopoverKey === `programs-${event.id}`}
                    onTogglePin={() => togglePin(`programs-${event.id}`)}
                    onClosePin={closePin}
                  />
                </td>

                <td className="cell-center">
                  <div className="date-time">
                    <strong>{event.date}</strong>
                    <span>
                      {event.timeIn}
                      {" - "}
                      {event.timeOut}
                    </span>
                  </div>
                </td>

                <td className="cell-center">{event.location}</td>

                <td className="cell-center">
                  <PdfPreviewCell
                    eventId={event.id}
                    docType="letter_of_approval"
                    label="Letter of Approval"
                    fileName={event.letterOfApproval}
                    isPinned={pinnedPopoverKey === `approval-${event.id}`}
                    onTogglePin={() => togglePin(`approval-${event.id}`)}
                    onClosePin={closePin}
                  />
                </td>

                <td className="cell-center">
                  {event.isSeminar ? (
                    <PdfPreviewCell
                      eventId={event.id}
                      docType="certificate_template"
                      label="Certificate Template"
                      fileName={event.certificateTemplate}
                      isPinned={pinnedPopoverKey === `certificate-${event.id}`}
                      onTogglePin={() => togglePin(`certificate-${event.id}`)}
                      onClosePin={closePin}
                    />
                  ) : (
                    <span className="pdf-no-certificate">No certificate</span>
                  )}
                </td>

                {(isSystemAdmin || isEventAdmin) && (
                  <td className="cell-center">
                    {hasActions ? (
                      <div className="event-actions">
                        {hasSystemAdminReviewActions && (
                          <>
                            <button
                              type="button"
                              className="approve-btn review-action-btn action-stack-btn"
                              aria-label="Approve Event"
                              title="Approve Event"
                              onClick={() => onApprove(event.id)}
                            >
                              <FontAwesomeIcon icon={faCircleCheck} />
                              <span>Approve</span>
                            </button>

                            <button
                              type="button"
                              className="delete-btn review-action-btn action-stack-btn"
                              aria-label="Decline Event"
                              title="Decline Event"
                              onClick={() => onDeclineClick(event)}
                            >
                              <FontAwesomeIcon icon={faXmark} />
                              <span>Decline</span>
                            </button>
                          </>
                        )}

                        {hasEventAdminEditActions && (
                          <>
                            <button
                              type="button"
                              className="view-btn action-stack-btn"
                              aria-label="Edit Event"
                              title="Edit Event"
                              onClick={() => onEditEvent(event)}
                            >
                              <FontAwesomeIcon icon={faPenToSquare} />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              className="delete-btn action-stack-btn"
                              aria-label="Delete Event"
                              title="Delete Event"
                              onClick={() => onDelete(event.id)}
                            >
                              <FontAwesomeIcon icon={faTrash} />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    ) : (
                      <span className="pdf-empty-dash">—</span>
                    )}
                  </td>
                )}
                </tr>
              );
            })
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
