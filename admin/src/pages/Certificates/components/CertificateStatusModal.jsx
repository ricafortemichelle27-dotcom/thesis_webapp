import {
    FontAwesomeIcon,
    faEnvelope,
    faXmark,
} from "../../../utils/icons.js";

const STATUS_BADGE_MAP = {
    sent: { label: "Sent", className: "status-sent" },
    failed: { label: "Failed", className: "status-failed" },
    generated: { label: "Pending", className: "status-pending" },
    not_sent: { label: "Pending", className: "status-pending" },
};

function getRecipientBadge(recipient) {
    if (!recipient.attendanceCompleted) {
        return { label: "Pending Time Out", className: "status-incomplete" };
    }
    if (!recipient.email) {
        return { label: "No Email", className: "status-no-email" };
    }
    return STATUS_BADGE_MAP[recipient.certificateStatus] || STATUS_BADGE_MAP.not_sent;
}

/**
 * Read-only modal displaying event attendees, checkout readiness, and automatic
 * certificate email delivery status.
 */
function CertificateStatusModal({
    template,
    payload,
    isLoading,
    error,
    onClose,
}) {
    if (!template) return null;

    const summary = payload?.summary || {
        totalAttendees: 0,
        completedAttendance: 0,
        incompleteAttendance: 0,
        withEmail: 0,
        missingEmail: 0,
        sentCount: 0,
        pendingCount: 0,
        failedCount: 0,
    };
    const recipients = payload?.recipients || [];
    const hasTemplate = Boolean(template.certificateTemplate);

    return (
        <div
            className="certificate-modal-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                className="certificate-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="certificateStatusTitle"
            >
                <div className="certificate-modal-header">
                    <div className="certificate-modal-title">
                        <div className="certificate-modal-icon">
                            <FontAwesomeIcon icon={faEnvelope} />
                        </div>
                        <div>
                            <h2 id="certificateStatusTitle">Certificate Delivery Status</h2>
                            <p>
                                {template.eventName} &bull; {template.eventDate || "—"}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="certificate-modal-close"
                        aria-label="Close certificate delivery status dialog"
                        onClick={onClose}
                    >
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>

                <div className="certificate-modal-metrics">
                    <div className="certificate-metric">
                        <span>Completed IN/OUT</span>
                        <strong>{summary.completedAttendance}</strong>
                    </div>
                    <div className="certificate-metric">
                        <span>Pending Time Out</span>
                        <strong>{summary.incompleteAttendance}</strong>
                    </div>
                    <div className="certificate-metric">
                        <span>Missing Email</span>
                        <strong>{summary.missingEmail}</strong>
                    </div>
                    <div className="certificate-metric">
                        <span>Sent</span>
                        <strong>{summary.sentCount}</strong>
                    </div>
                </div>

                <div className="certificate-modal-banner banner-info">
                    Certificates are emailed automatically once a student completes Attendance OUT
                    and has an email address on record.
                </div>

                {!hasTemplate && (
                    <div className="certificate-modal-banner banner-warning">
                        No certificate PDF template is uploaded for this event yet.
                    </div>
                )}

                {error && (
                    <div className="certificate-modal-banner banner-error" role="alert">
                        {error}
                    </div>
                )}

                <div className="certificate-recipient-table-wrap">
                    {isLoading ? (
                        <div className="certificate-modal-empty">
                            Loading checked-in attendees...
                        </div>
                    ) : recipients.length === 0 ? (
                        <div className="certificate-modal-empty">
                            No attendees have checked in for this event yet.
                        </div>
                    ) : (
                        <table className="certificate-recipient-table">
                            <thead>
                                <tr>
                                    <th>STUDENT</th>
                                    <th>ATTENDANCE</th>
                                    <th>EMAIL</th>
                                    <th>STATUS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recipients.map((recipient) => {
                                    const badge = getRecipientBadge(recipient);
                                    const attendanceTitle = `IN: ${recipient.timeIn || "—"} | OUT: ${recipient.timeOut || "—"}`;
                                    return (
                                        <tr key={recipient.studentPk}>
                                            <td>
                                                <strong>{recipient.studentName}</strong>
                                                <span>{recipient.studentId}</span>
                                            </td>
                                            <td title={attendanceTitle}>
                                                {recipient.attendanceCompleted ? "IN & OUT" : "IN only"}
                                            </td>
                                            <td>
                                                {recipient.email || (
                                                    <span className="missing-email-text">
                                                        No email on record
                                                    </span>
                                                )}
                                            </td>
                                            <td>
                                                <span className={`cert-status-badge ${badge.className}`}>
                                                    {badge.label}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>

                <div className="certificate-modal-actions">
                    <button
                        type="button"
                        className="certificate-view-btn"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default CertificateStatusModal;
