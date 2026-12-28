import {
    faCertificate,
    faCircleCheck,
    faCloudArrowUp,
    faFilePdf,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    formatUploadedSubtext,
    getUploadedDisplayName,
} from "../utils/eventFormUtils.js";

/** Letter of Approval and Certificate Template PDF upload inputs for AddEvent. */
function EventDocumentsSection({
    approvalFile,
    setApprovalFile,
    certificateFile,
    setCertificateFile,
    onFileChange,
}) {
    const documents = [
        {
            key: "approval",
            label: "Letter of Approval",
            file: approvalFile,
            setFile: setApprovalFile,
            icon: faFilePdf,
            placeholder: "Upload Letter of Approval",
        },
        {
            key: "certificate",
            label: "Certificate Template",
            file: certificateFile,
            setFile: setCertificateFile,
            icon: faCertificate,
            placeholder: "Upload Certificate Template",
        },
    ];

    return (
        <div className="add-event-section">
            <h3>Event Documents</h3>

            <div className="upload-grid">
                {documents.map((doc) => {
                    const isUploaded = Boolean(doc.file);
                    return (
                        <div className="upload-group" key={doc.key}>
                            <label>
                                {doc.label} <span>*</span>
                            </label>

                            <label
                                className={`pdf-upload-box ${isUploaded ? "is-uploaded" : ""}`}
                            >
                                <input
                                    type="file"
                                    accept="application/pdf,.pdf"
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
                                        {formatUploadedSubtext(doc.file)}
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
        </div>
    );
}

export default EventDocumentsSection;
