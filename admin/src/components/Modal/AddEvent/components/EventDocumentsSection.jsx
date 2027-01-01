import { useState } from "react";
import {
    faCircleCheck,
    faCloudArrowUp,
    faFilePdf,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCertificate } from "../../../../utils/icons.js";
import {
    formatUploadedSubtext,
    getUploadedDisplayName,
} from "../utils/eventFormUtils.js";
import SampleCertificateModal from "./SampleCertificateModal.jsx";

/** Letter of Approval and Certificate Template PDF upload inputs for AddEvent. */
function EventDocumentsSection({
    isSeminar,
    approvalFile,
    setApprovalFile,
    certificateFile,
    setCertificateFile,
    onFileChange,
}) {
    const [isSampleModalOpen, setIsSampleModalOpen] = useState(false);

    const documents = [
        {
            key: "approval",
            label: "Letter of Approval",
            file: approvalFile,
            setFile: setApprovalFile,
            icon: faFilePdf,
            placeholder: "Upload Letter of Approval",
            required: true,
            disabled: false,
            disabledText: "",
        },
        {
            key: "certificate",
            label: "Certificate Template",
            file: isSeminar ? certificateFile : null,
            setFile: setCertificateFile,
            icon: faCertificate,
            placeholder: isSeminar
                ? "Upload Certificate Template"
                : "Certificates Disabled (Not a Seminar)",
            required: isSeminar,
            disabled: !isSeminar,
            disabledText:
                "Check \"This event is a seminar\" above to enable certificate template upload.",
        },
    ];

    return (
        <div className="add-event-section">
            <h3>Event Documents</h3>

            <div className="upload-grid">
                {documents.map((doc) => {
                    const isUploaded = Boolean(doc.file) && !doc.disabled;
                    return (
                        <div className="upload-group" key={doc.key}>
                            <div className="upload-label-row">
                                <label>
                                    {doc.label} {doc.required && <span>*</span>}
                                    {doc.disabled && (
                                        <span className="upload-optional-note">
                                            (Seminars only)
                                        </span>
                                    )}
                                </label>
                                {doc.key === "certificate" && (
                                    <button
                                        type="button"
                                        className="view-sample-certificate-link"
                                        onClick={() => setIsSampleModalOpen(true)}
                                    >
                                        View Sample Certificate Template
                                    </button>
                                )}
                            </div>

                            <label
                                className={`pdf-upload-box ${isUploaded ? "is-uploaded" : ""} ${doc.disabled ? "is-disabled" : ""}`}
                            >
                                <input
                                    type="file"
                                    accept="application/pdf,.pdf"
                                    disabled={doc.disabled}
                                    onChange={(e) => onFileChange(e, doc.setFile)}
                                />

                                <div className="upload-icon">
                                    <FontAwesomeIcon icon={doc.icon} />
                                </div>

                                <div className="upload-content">
                                    <div className="upload-title-row">
                                        <strong>
                                            {getUploadedDisplayName(
                                                doc.file,
                                                doc.placeholder
                                            )}
                                        </strong>
                                        {isUploaded && (
                                            <span className="upload-status-badge">
                                                Uploaded
                                            </span>
                                        )}
                                    </div>

                                    <span className="upload-subtext">
                                        {doc.disabled
                                            ? doc.disabledText
                                            : formatUploadedSubtext(doc.file)}
                                    </span>
                                </div>

                                <FontAwesomeIcon
                                    className="upload-arrow"
                                    icon={isUploaded ? faCircleCheck : faCloudArrowUp}
                                />
                            </label>
                        </div>
                    );
                })}
            </div>

            <SampleCertificateModal
                isOpen={isSampleModalOpen}
                onClose={() => setIsSampleModalOpen(false)}
            />
        </div>
    );
}

export default EventDocumentsSection;
