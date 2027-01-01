import { useEffect } from "react";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import sampleCertificateImg from "../../../../assets/sample_certificate_template.jpg";

/** Modal showing a sample fillable PDF certificate template and setup instructions. */
function SampleCertificateModal({ isOpen, onClose }) {
    useEffect(() => {
        if (!isOpen) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                event.stopPropagation();
                onClose();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    return (
        <div
            className="sample-cert-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sample-certificate-title"
            onMouseDown={(e) => {
                e.stopPropagation();
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                className="sample-cert-modal"
                onMouseDown={(e) => e.stopPropagation()}
            >
                <div className="sample-cert-header">
                    <div>
                        <h3 id="sample-certificate-title">Sample Certificate Template</h3>
                        <p>Fillable PDF Guide — Automatic Attendee Name Stamping</p>
                    </div>
                    <button
                        type="button"
                        className="sample-cert-close-btn"
                        aria-label="Close sample certificate modal"
                        onClick={onClose}
                    >
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>

                <div className="sample-cert-body">
                    <figure className="sample-cert-preview-card">
                        <img
                            src={sampleCertificateImg}
                            alt="Sample Westmead International School fillable PDF certificate template showing the student_name form field"
                            className="sample-cert-preview-img"
                        />
                        <figcaption>
                            Place a single fillable PDF text field named{" "}
                            <code>student_name</code> (shown in dashed blue above) where
                            each attendee&apos;s full name should appear.
                        </figcaption>
                    </figure>

                    <div className="sample-cert-instructions">
                        <h4>How to Create a Fillable PDF Certificate</h4>
                        <ol className="sample-cert-steps">
                            <li>
                                <strong>Design a 1-page Landscape PDF:</strong> Create your
                                certificate in Canva, PowerPoint, or Illustrator (A4 or US
                                Letter landscape), leave the attendee name line{" "}
                                <strong>blank</strong> (no sample name), and export as{" "}
                                <strong>PDF Standard</strong> (under 10 MB, not
                                password-protected).
                            </li>
                            <li>
                                <strong>Add a Fillable Text Field:</strong> Open the PDF in{" "}
                                <strong>Adobe Acrobat</strong>,{" "}
                                <strong>LibreOffice Writer</strong>, <strong>Sejda</strong>,
                                or <strong>PDFescape</strong> and place a single{" "}
                                <strong>Text Form Field</strong> right above the name line
                                where the attendee&apos;s name should appear.
                            </li>
                            <li>
                                <strong>
                                    Name the field <code>student_name</code>:
                                </strong>{" "}
                                Set the form field&apos;s exact <strong>Name</strong>{" "}
                                property to <code>student_name</code>{" "}
                                <em>
                                    (also accepted: <code>recipient_name</code>,{" "}
                                    <code>participant_name</code>, <code>full_name</code>,
                                    or <code>name</code>)
                                </em>
                                , and set your preferred font, size, color, and centered
                                alignment.
                            </li>
                            <li>
                                <strong>Save and upload:</strong> Upload the fillable PDF
                                under <strong>Certificate Template</strong>. When a student
                                completes Attendance OUT (or when you send certificates),
                                the system automatically fills <code>student_name</code>{" "}
                                with their registered full name, flattens the PDF so it
                                cannot be edited, and emails it to their registered email.
                            </li>
                        </ol>
                    </div>
                </div>

                <div className="sample-cert-footer">
                    <button
                        type="button"
                        className="sample-cert-close-primary"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default SampleCertificateModal;
