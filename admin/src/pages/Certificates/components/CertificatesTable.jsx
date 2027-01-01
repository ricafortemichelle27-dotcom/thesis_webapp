import {
    FontAwesomeIcon,
    faCertificate,
    faFilePdf,
    faEye,
    faPaperPlane,
} from "../../../utils/icons.js";

/**
 * Renders the desktop table of approved event certificate templates.
 */
function CertificatesTable({
    templates,
    highlightedTemplateIds,
    isLoading,
    error,
    onViewTemplate,
    onOpenSendModal,
}) {
    return (
        <div className="certificate-table-container">
            <table className="certificate-table">
                <thead>
                    <tr>
                        <th>EVENT</th>
                        <th>UPLOADED TEMPLATE</th>
                        <th>EVENT DATE</th>
                        <th>CERTIFICATES SENT</th>
                        <th>ACTION</th>
                    </tr>
                </thead>

                <tbody>
                    {templates.length > 0 ? (
                        templates.map((template, index) => (
                            <tr
                                key={template.id}
                                data-certificate-event-id={template.id}
                                className={
                                    highlightedTemplateIds?.has(Number(template.id))
                                        ? "is-notification-highlighted"
                                        : undefined
                                }
                            >
                                {/* EVENT */}
                                <td>
                                    <div className="certificate-event-cell">
                                        <div className="certificate-event-number">
                                            {String(index + 1).padStart(2, "0")}
                                        </div>

                                        <div className="certificate-event-details">
                                            <strong>{template.eventName}</strong>
                                            <span>Event #{template.id}</span>
                                        </div>
                                    </div>
                                </td>

                                {/* TEMPLATE */}
                                <td>
                                    <div className="template-file-cell">
                                        <div className="template-file-icon">
                                            <FontAwesomeIcon icon={faFilePdf} />
                                        </div>

                                        <div className="template-file-details">
                                            <strong>{template.fileName}</strong>
                                            <span>PDF Template</span>
                                        </div>
                                    </div>
                                </td>

                                {/* EVENT DATE */}
                                <td>
                                    <div className="sent-details">
                                        <strong>{template.eventDate || "—"}</strong>
                                        <span>Approved event</span>
                                    </div>
                                </td>

                                {/* CERTIFICATES SENT */}
                                <td>
                                    <div className="sent-details">
                                        <strong>
                                            {template.certificatesSent} / {template.eligibleAttendeesCount}
                                        </strong>
                                        <span>Completed attendees emailed</span>
                                    </div>
                                </td>

                                {/* ACTION */}
                                <td>
                                    <div className="certificate-actions">
                                        <button
                                            type="button"
                                            className="certificate-view-btn"
                                            title={template.certificateTemplate
                                                ? "Preview Template"
                                                : "Certificate template unavailable"}
                                            disabled={!template.certificateTemplate}
                                            onClick={() => onViewTemplate(template)}
                                        >
                                            <FontAwesomeIcon icon={faEye} />
                                            <span>View</span>
                                        </button>

                                        <button
                                            type="button"
                                            className="certificate-send-btn"
                                            title={template.certificateTemplate
                                                ? "Email Certificates to Attendees"
                                                : "Certificate template unavailable"}
                                            disabled={!template.certificateTemplate}
                                            onClick={() => onOpenSendModal(template)}
                                        >
                                            <FontAwesomeIcon icon={faPaperPlane} />
                                            <span>Send</span>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="5" className="certificate-empty-cell">
                                <div className="certificate-empty-state">
                                    <div className="certificate-empty-icon">
                                        <FontAwesomeIcon icon={faCertificate} />
                                    </div>

                                    <h3>
                                        {isLoading
                                            ? "Loading approved events"
                                            : error
                                                ? "Unable to load approved events"
                                                : "No Approved Events"}
                                    </h3>

                                    <p>
                                        {error ||
                                            "Approved seminar events with certificate templates will appear here."}
                                    </p>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default CertificatesTable;
