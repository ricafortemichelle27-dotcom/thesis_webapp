import { apiUrl } from "../../../../utils/api.js";
import PdfCanvasViewer from "../../../PdfViewer/PdfCanvasViewer.jsx";
import { getFileUrl } from "../utils/eventViewFormatters.js";

/** Preview uploaded Letter of Approval and Certificate Template PDFs side by side. */
function EventDocumentsSection({ event }) {
    const isSeminar = Boolean(Number(event.is_seminar ?? event.isSeminar ?? 0));
    const hasApproval = Boolean(
        (event.letterOfApproval && event.letterOfApproval !== "—") || event.letter_of_approval
    );
    const hasCertificate = Boolean(
        (event.certificateTemplate && event.certificateTemplate !== "—") ||
            event.certificate_template
    );
    const letterOfApprovalUrl = hasApproval
        ? event.id
            ? apiUrl(`/api/events/${event.id}/document/letter_of_approval`)
            : getFileUrl(event.letterOfApproval || event.letter_of_approval)
        : "";
    const certificateTemplateUrl = isSeminar && hasCertificate
        ? event.id
            ? apiUrl(`/api/events/${event.id}/document/certificate_template`)
            : getFileUrl(event.certificateTemplate || event.certificate_template)
        : null;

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
            fileName: isSeminar
                ? event.certificateTemplate || event.certificate_template
                : "Not required (Non-seminar event)",
            url: certificateTemplateUrl,
            emptyText: isSeminar
                ? "No Certificate Template available."
                : "Certificates are disabled for non-seminar events.",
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
                            <div className="view-event-pdf-preview">
                                <PdfCanvasViewer url={doc.url} />
                            </div>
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
