import {
    FontAwesomeIcon,
    faEnvelope,
    faPaperPlane,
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
 * Modal displaying event attendees, email readiness, delivery status, and send controls.
 */
function SendCertificatesModal({
    template,
    payload,
    isLoading,
    error,
    isSending,
    sendOutcome,
    onClose,
    onSend,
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
                aria-labelledby="sendCertificatesTitle"
            >
                <div className="certificate-modal-header">
                    <div className="certificate-modal-title">
                        <div className="certificate-modal-icon">
                            <FontAwesomeIcon icon={faEnvelope} />
                        </div>
                        <div>
                            <h2 id="sendCertificatesTitle">Send Certificates</h2>
                            <p>
                                {template.eventName} &bull; {template.eventDate || "—"}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="certificate-modal-close"
                        aria-label="Close send certificates dialog"
                        disabled={isSending}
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

                {sendOutcome && (
                    <div
                        className={`certificate-modal-banner ${
                            sendOutcome.failed > 0 ? "banner-warning" : "banner-success"
                        }`}
                    >
                        <strong>{sendOutcome.message}</strong>
                        <span>
                            {" "}
                            (Sent: {sendOutcome.sent}, Already sent: {sendOutcome.alreadySent},
                            Skipped no email: {sendOutcome.skippedNoEmail}, Incomplete attendance:{" "}
                            {sendOutcome.skippedIncompleteAttendance || 0}, Failed:{" "}
                            {sendOutcome.failed})
                        </span>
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
                        disabled={isSending}
                        onClick={onClose}
                    >
                        Close
                    </button>

                    {summary.sentCount > 0 && summary.withEmail > 0 && (
                        <button
                            type="button"
                            className="certificate-view-btn"
                            disabled={isSending || !hasTemplate || isLoading}
                            onClick={() => onSend({ resend: true })}
                        >
                            {isSending ? "Sending..." : "Resend to All"}
                        </button>
                    )}

                    <button
                        type="button"
                        className="certificate-send-btn"
                        disabled={
                            isSending ||
                            isLoading ||
                            !hasTemplate ||
                            summary.pendingCount === 0
                        }
                        onClick={() => onSend({ resend: false })}
                    >
                        <FontAwesomeIcon icon={faPaperPlane} />
                        <span>
                            {isSending
                                ? "Sending..."
                                : `Send to Pending (${summary.pendingCount})`}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default SendCertificatesModal;
