import { getFileUrl } from "../utils/eventViewFormatters.js";

/** Preview uploaded Letter of Approval and Certificate Template PDFs side by side. */
function EventDocumentsSection({ event }) {
    const letterOfApprovalUrl = getFileUrl(
        event.letterOfApproval || event.letter_of_approval
    );
    const certificateTemplateUrl = getFileUrl(
        event.certificateTemplate || event.certificate_template
    );

    const cards = [
        {
            label: "Letter of Approval",
            title: "Letter of Approval Preview",
            fileName: event.letterOfApproval || event.letter_of_approval,
            url: letterOfApprovalUrl,
            emptyText: "No Letter of Approval available.",
        },
        {
            label: "Certificate Template",
            title: "Certificate Template Preview",
            fileName: event.certificateTemplate || event.certificate_template,
            url: certificateTemplateUrl,
            emptyText: "No Certificate Template available.",
        },
    ];

    return (
        <section className="view-event-section">
            <div className="view-event-section-heading">
                <h2>Event Documents</h2>
                <p>Preview the documents uploaded for this event.</p>
            </div>

            <div className="view-event-document-grid">
                {cards.map((doc) => (
                    <div className="view-event-document-card" key={doc.label}>
                        <div className="view-event-document-header">
                            <div>
                                <span>{doc.label}</span>
                                <strong>{doc.fileName || "No file uploaded"}</strong>
                            </div>
                        </div>

                        {doc.url ? (
                            <iframe
                                title={doc.title}
                                src={doc.url}
                                className="view-event-pdf-preview"
                            />
                        ) : (
                            <div className="view-event-pdf-empty">{doc.emptyText}</div>
                        )}
                    </div>
                ))}
            </div>
        </section>
    );
}

export default EventDocumentsSection;
