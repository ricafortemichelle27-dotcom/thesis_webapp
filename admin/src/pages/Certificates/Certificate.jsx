import "./Certificate.css";
import {
    FontAwesomeIcon,
    faCertificate,
} from "../../utils/icons.js";
import { useCertificateTemplates } from "./hooks/useCertificateTemplates.js";
import CertificatesTable from "./components/CertificatesTable.jsx";
import CertificatesMobileList from "./components/CertificatesMobileList.jsx";
import SendCertificatesModal from "./components/SendCertificatesModal.jsx";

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
        isSending,
        sendOutcome,
        handleOpenSendModal,
        handleCloseSendModal,
        handleSendCertificates,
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
                        the template) are automatically emailed upon Attendance OUT. Use Send to
                        preview status, send pending certificates, or resend to attendees who
                        completed both Attendance IN and Attendance OUT.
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
                    onOpenSendModal={handleOpenSendModal}
                />

                <CertificatesMobileList
                    templates={templates}
                    highlightedTemplateIds={highlightedTemplateIds}
                    onViewTemplate={handleViewTemplate}
                    onOpenSendModal={handleOpenSendModal}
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

            <SendCertificatesModal
                template={selectedTemplate}
                payload={recipientPayload}
                isLoading={isLoadingRecipients}
                error={recipientsError}
                isSending={isSending}
                sendOutcome={sendOutcome}
                onClose={handleCloseSendModal}
                onSend={handleSendCertificates}
            />
        </div>
    );
}

export default Certificate;
