/**
 * Animated concentric fingerprint scanner icon ring displayed across scan states.
 */
export default function ScannerVisual({
    type = "default",
    icon = "fa-fingerprint",
    scanning = false,
}) {
    return (
        <div className={`fingerprint-scanner-area ${type}`}>
            <div className="fingerprint-ring fingerprint-ring-outer" />
            <div className="fingerprint-ring fingerprint-ring-middle" />

            <div className="fingerprint-icon-container">
                <i className={`fa-solid ${icon}`} />
            </div>

            {scanning && <div className="fingerprint-scan-line" />}
        </div>
    );
}
