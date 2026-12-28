import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";

import {
    ProcessingStateView,
    ReadyStateView,
    ScanningStateView,
} from "./components/ScanActiveStates.jsx";
import ScanResultStateView from "./components/ScanResultStates.jsx";
import { useFingerprintScanSession } from "./hooks/useFingerprintScanSession.js";
import {
    getEventTitle,
    getScanSubtitle,
} from "./utils/attendanceWindow.js";

import "./FingerprintScan.css";

/**
 * Kiosk biometric capture screen supporting both student registration enrollment
 * and event attendance check-in/check-out flows.
 */
function FingerprintScan() {
    const {
        scanMode,
        scanState,
        eventData,
        scanProgress,
        attendanceResult,
        feedback,
        attendanceMode,
        startScan,
        cancelScan,
        tryAgain,
        handleDone,
        handleBack,
    } = useFingerprintScanSession();

    const eventName = getEventTitle(eventData);

    const renderScanState = () => {
        if (scanState === "scanning") {
            return (
                <ScanningStateView
                    scanMode={scanMode}
                    scanProgress={scanProgress}
                    onCancelScan={cancelScan}
                />
            );
        }

        if (scanState === "identified" || scanState === "checking-eligibility") {
            return <ProcessingStateView variant={scanState} />;
        }

        if (scanState === "ready") {
            return (
                <ReadyStateView
                    scanMode={scanMode}
                    feedback={feedback}
                    onStartScan={startScan}
                />
            );
        }

        return (
            <ScanResultStateView
                scanState={scanState}
                eventName={eventName}
                attendanceResult={attendanceResult}
                feedback={feedback}
                onDone={handleDone}
                onTryAgain={tryAgain}
            />
        );
    };

    return (
        <div className="fingerprint-app">
            <div
                className="fingerprint-background"
                style={{
                    backgroundImage: `url(${backgroundImage})`,
                }}
            />

            <div className="fingerprint-background-overlay" />

            <div className="fingerprint-page">
                <main className="fingerprint-content">
                    <div className="fingerprint-top">
                        <button
                            className="fingerprint-back-button"
                            type="button"
                            aria-label="Go back"
                            onClick={handleBack}
                        >
                            <i className="fa-solid fa-arrow-left" />
                        </button>

                        <div className="fingerprint-school-brand">
                            <img
                                src={wisLogo}
                                alt="Westmead International School Logo"
                                className="fingerprint-school-logo"
                            />

                            <div className="fingerprint-school-text">
                                <div className="fingerprint-westmead">WESTMEAD</div>
                                <div className="fingerprint-international">
                                    INTERNATIONAL SCHOOL
                                </div>
                            </div>
                        </div>
                    </div>

                    <section className="fingerprint-card">
                        <div className="fingerprint-title-row">
                            <span className="fingerprint-title-line" />
                            <h1>FINGERPRINT SCAN</h1>
                            <span className="fingerprint-title-line" />
                        </div>

                        <p className="fingerprint-subtitle">
                            {getScanSubtitle(scanMode, attendanceMode)}
                        </p>

                        {feedback &&
                            scanState !== "ready" &&
                            scanState !== "attendance-completed" && (
                                <p
                                    role="alert"
                                    style={{ textAlign: "center", padding: "10px 16px" }}
                                >
                                    {feedback}
                                </p>
                            )}

                        <div key={scanState} className="fingerprint-state-transition">
                            {renderScanState()}
                        </div>
                    </section>

                    <div className="fingerprint-bottom-space" />
                </main>
            </div>
        </div>
    );
}

export default FingerprintScan;
