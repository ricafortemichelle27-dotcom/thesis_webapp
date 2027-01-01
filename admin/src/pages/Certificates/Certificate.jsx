import "./Certificate.css";
import {
    FontAwesomeIcon,
    faCertificate,
} from "../../utils/icons.js";
import { useCertificateTemplates } from "./hooks/useCertificateTemplates.js";
import CertificatesTable from "./components/CertificatesTable.jsx";
import CertificatesMobileList from "./components/CertificatesMobileList.jsx";
import CertificateStatusModal from "./components/CertificateStatusModal.jsx";

function Certificate() {
    const {
        templates,
        highlightedTemplateIds,
        isLoading,
        error,
        handleViewTemplate,
        selectedTemplate,
        recipientPayload,
        isLoadingRecipients,
        recipientsError,
        handleOpenStatusModal,
        handleCloseStatusModal,
    } = useCertificateTemplates();

    return (
        <div className="certificate-page">
            {/* INFORMATION CARD */}
            <div className="certificate-info-card">
                <div className="certificate-info-icon">
                    <FontAwesomeIcon icon={faCertificate} />
                </div>

                <div className="certificate-info-content">
                    <h3>Certificate Templates &amp; Email Delivery</h3>
                    <p>
                        Personalized PDF certificates (with each student&apos;s name stamped on
                        the template) are automatically emailed as soon as each attendee completes
                        Attendance OUT. Use Status to view attendee checkout and email delivery
                        progress.
                    </p>
                </div>
            </div>

            {/* TEMPLATE SECTION */}
            <section className="certificate-section">
                <div className="certificate-section-header">
                    <div>
                        <h2>Approved Events</h2>
                        <p>
                            Certificate templates available for approved events.
                        </p>
                    </div>

                    <div className="template-count">
                        <span className="template-count-number">
                            {templates.length}
                        </span>
                        <span className="template-count-label">
                            Templates
                        </span>
                    </div>
                </div>

                <CertificatesTable
                    templates={templates}
                    highlightedTemplateIds={highlightedTemplateIds}
                    isLoading={isLoading}
                    error={error}
                    onViewTemplate={handleViewTemplate}
                    onOpenStatusModal={handleOpenStatusModal}
                />

                <CertificatesMobileList
                    templates={templates}
                    highlightedTemplateIds={highlightedTemplateIds}
                    onViewTemplate={handleViewTemplate}
                    onOpenStatusModal={handleOpenStatusModal}
                />

                {/* FOOTER */}
                <div className="certificate-footer">
                    <span>
                        Showing {templates.length} approved
                        {templates.length === 1 ? " event" : " events"}
                    </span>

                    <span className="certificate-footer-note">
                        PDF files only
                    </span>
                </div>
            </section>

            <CertificateStatusModal
                template={selectedTemplate}
                payload={recipientPayload}
                isLoading={isLoadingRecipients}
                error={recipientsError}
                onClose={handleCloseStatusModal}
            />
        </div>
    );
}

export default Certificate;
