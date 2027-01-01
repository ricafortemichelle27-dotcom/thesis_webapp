import {
    FontAwesomeIcon,
    faFilePdf,
    faEye,
    faPaperPlane,
} from "../../../utils/icons.js";

/**
 * Renders the mobile card list of approved event certificate templates.
 */
function CertificatesMobileList({
    templates,
    highlightedTemplateIds,
    onViewTemplate,
    onOpenSendModal,
}) {
    return (
        <div className="mobile-template-list">
            {templates.map((template, index) => (
                <div
                    className={`mobile-template-card${highlightedTemplateIds?.has(Number(template.id)) ? " is-notification-highlighted" : ""}`}
                    data-certificate-event-id={template.id}
                    key={template.id}
                >
                    <div className="mobile-template-top">
                        <div className="certificate-event-number">
                            {String(index + 1).padStart(2, "0")}
                        </div>

                        <div>
                            <h3>{template.eventName}</h3>
                            <span>Event #{template.id}</span>
                        </div>
                    </div>

                    <div className="mobile-template-file">
                        <div className="template-file-icon">
                            <FontAwesomeIcon icon={faFilePdf} />
                        </div>

                        <div className="template-file-details">
                            <strong>{template.fileName}</strong>
                            <span>PDF Template</span>
                        </div>
                    </div>

                    <div className="mobile-template-sent">
                        <span>Event Date: {template.eventDate || "—"}</span>
                        <strong>
                            {template.certificatesSent} / {template.eligibleAttendeesCount} sent
                        </strong>
                    </div>

                    <div className="mobile-template-actions">
                        <button
                            type="button"
                            className="certificate-view-btn"
                            disabled={!template.certificateTemplate}
                            title={template.certificateTemplate
                                ? "Preview Template"
                                : "Certificate template unavailable"}
                            onClick={() => onViewTemplate(template)}
                        >
                            <FontAwesomeIcon icon={faEye} />
                            View
                        </button>

                        <button
                            type="button"
                            className="certificate-send-btn"
                            disabled={!template.certificateTemplate}
                            title={template.certificateTemplate
                                ? "Email Certificates to Attendees"
                                : "Certificate template unavailable"}
                            onClick={() => onOpenSendModal(template)}
                        >
                            <FontAwesomeIcon icon={faPaperPlane} />
                            Send
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default CertificatesMobileList;
