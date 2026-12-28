import ScannerVisual from "./ScannerVisual.jsx";

const PROCESSING_VARIANTS = {
    identified: {
        icon: "fa-user-check",
        statusLabel: "IDENTIFIED",
        heading: "Fingerprint Identified",
        description:
            "Your fingerprint was recognized. The system is now verifying your event eligibility.",
        waitingTitle: "Verifying student record",
        waitingDescription: "Please wait while your information is being checked.",
    },
    "checking-eligibility": {
        icon: "fa-user-shield",
        statusLabel: "VERIFYING",
        heading: "Checking Eligibility",
        description:
            "The system is checking whether you are eligible to attend this event.",
        waitingTitle: "Checking event eligibility",
        waitingDescription: "Please wait for the attendance result.",
    },
};

/**
 * Initial prompt state allowing a student to begin fingerprint scanning.
 */
export function ReadyStateView({ scanMode, feedback, onStartScan }) {
    return (
        <div className="fingerprint-state">
            <ScannerVisual />

            <div className="fingerprint-message">
                <div className="fingerprint-status-label ready">
                    <span className="fingerprint-status-dot" />
                    READY
                </div>

                <h2>Ready to Scan</h2>

                <p>
                    Place your finger properly on the fingerprint scanner, then press the
                    button below to begin scanning.
                </p>
            </div>

            {scanMode === "attendance" && feedback && (
                <div style={{ width: "100%", maxWidth: 400, margin: "0 auto 18px" }}>
                    <p role="alert">{feedback}</p>
                </div>
            )}

            <button
                className="fingerprint-start-button"
                type="button"
                onClick={onStartScan}
            >
                <i className="fa-solid fa-fingerprint" />
                <span>Start Fingerprint Scan</span>
                <i className="fa-solid fa-arrow-right" />
            </button>
        </div>
    );
}

/**
 * Live fingerprint capture progress view during active enrollment or attendance scanning.
 */
export function ScanningStateView({ scanMode, scanProgress, onCancelScan }) {
    return (
        <div className="fingerprint-state">
            <ScannerVisual type="scanning" scanning={true} />

            <div className="fingerprint-message">
                <div className="fingerprint-status-label scanning">
                    <span className="fingerprint-status-dot" />
                    SCANNING
                </div>

                <h2>Scanning...</h2>

                <p>
                    {scanProgress.message ||
                        "Keep your finger steady on the scanner while the system captures your fingerprint."}
                </p>
            </div>

            <div className="fingerprint-waiting-box">
                <div className="fingerprint-loader" />

                <div>
                    <strong>
                        {scanMode === "enrollment"
                            ? `Reading fingerprint (${scanProgress.scanCount} of ${scanProgress.totalScans})`
                            : "Reading fingerprint"}
                    </strong>

                    <p>
                        {scanMode === "enrollment"
                            ? "Follow the prompt above to complete all 3 scans."
                            : "Please do not remove your finger."}
                    </p>
                </div>
            </div>

            <button
                className="fingerprint-cancel-button"
                type="button"
                onClick={onCancelScan}
            >
                Cancel Scan
            </button>
        </div>
    );
}

/**
 * Shared waiting view for intermediate identification and eligibility verification states.
 */
export function ProcessingStateView({ variant }) {
    const copy = PROCESSING_VARIANTS[variant] || PROCESSING_VARIANTS.identified;

    return (
        <div className="fingerprint-state">
            <ScannerVisual type="processing" icon={copy.icon} />

            <div className="fingerprint-message">
                <div className="fingerprint-status-label processing">
                    <span className="fingerprint-status-dot" />
                    {copy.statusLabel}
                </div>

                <h2>{copy.heading}</h2>
                <p>{copy.description}</p>
            </div>

            <div className="fingerprint-waiting-box">
                <div className="fingerprint-loader" />

                <div>
                    <strong>{copy.waitingTitle}</strong>
                    <p>{copy.waitingDescription}</p>
                </div>
            </div>
        </div>
    );
}
