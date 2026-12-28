import ScannerVisual from "./ScannerVisual.jsx";

function ScanResultLayout({
    visualType,
    visualIcon,
    messageClassName = "",
    labelType,
    labelIcon,
    labelText,
    title,
    description,
    eventName = "",
    resultBoxType,
    resultBoxIcon,
    resultBoxTitle,
    resultBoxDescription,
    actionClassName,
    actionLabel,
    actionIcon = "",
    actionIconPosition = "trailing",
    onAction,
}) {
    return (
        <div className="fingerprint-state">
            <ScannerVisual type={visualType} icon={visualIcon} />

            <div
                className={`fingerprint-message${
                    messageClassName ? ` ${messageClassName}` : ""
                }`}
            >
                <div className={`fingerprint-status-label ${labelType}`}>
                    <i className={`fa-solid ${labelIcon}`} />
                    {labelText}
                </div>

                <h2>{title}</h2>
                <p>{description}</p>
            </div>

            {eventName && (
                <div className="fingerprint-event-box">
                    <span>Event</span>
                    <strong>{eventName}</strong>
                </div>
            )}

            <div className={`fingerprint-result-box ${resultBoxType}`}>
                <div className="fingerprint-result-icon">
                    <i className={`fa-solid ${resultBoxIcon}`} />
                </div>

                <div>
                    <strong>{resultBoxTitle}</strong>
                    <p>{resultBoxDescription}</p>
                </div>
            </div>

            <button
                className={actionClassName}
                type="button"
                onClick={onAction}
            >
                {actionIcon && actionIconPosition === "leading" && (
                    <i className={`fa-solid ${actionIcon}`} />
                )}
                {actionIcon ? <span>{actionLabel}</span> : actionLabel}
                {actionIcon && actionIconPosition === "trailing" && (
                    <i className={`fa-solid ${actionIcon}`} />
                )}
            </button>
        </div>
    );
}

const STATIC_RESULT_CONFIGS = {
    "enrollment-success": {
        visualType: "success",
        visualIcon: "fa-check",
        messageClassName: "success-message",
        labelType: "success",
        labelIcon: "fa-circle-check",
        labelText: "SUCCESS",
        title: "Fingerprint Enrollment Successful",
        description: "Your fingerprint has been successfully registered.",
        resultBoxType: "success",
        resultBoxIcon: "fa-check",
        resultBoxTitle: "Registration completed",
        resultBoxDescription: "Your fingerprint enrollment was completed successfully.",
        actionClassName: "fingerprint-done-button",
        actionLabel: "Done",
        actionIcon: "fa-arrow-right",
        actionIconPosition: "trailing",
    },
    "not-eligible": {
        visualType: "warning",
        visualIcon: "fa-user-lock",
        messageClassName: "warning-message",
        labelType: "warning",
        labelIcon: "fa-triangle-exclamation",
        labelText: "NOT ELIGIBLE",
        title: "Not Eligible for This Event",
        description:
            "Your fingerprint was recognized, but your student record does not meet the eligibility requirements for this event.",
        resultBoxType: "warning",
        resultBoxIcon: "fa-ban",
        resultBoxTitle: "Attendance not recorded",
        resultBoxDescription: "No check-in or check-out record was created.",
        actionClassName: "fingerprint-secondary-button",
        actionLabel: "Return to Event",
        actionIcon: "",
        actionIconPosition: "none",
    },
    "not-recognized": {
        visualType: "failed",
        visualIcon: "fa-fingerprint",
        messageClassName: "failed-message",
        labelType: "failed",
        labelIcon: "fa-circle-exclamation",
        labelText: "NOT RECOGNIZED",
        title: "Fingerprint Not Recognized",
        description:
            "The scanned fingerprint could not be matched with a registered student.",
        resultBoxType: "failed",
        resultBoxIcon: "fa-user-xmark",
        resultBoxTitle: "Student not identified",
        resultBoxDescription:
            "Make sure you are registered and try scanning your fingerprint again.",
        actionClassName: "fingerprint-try-again-button",
        actionLabel: "Try Again",
        actionIcon: "fa-rotate-right",
        actionIconPosition: "leading",
    },
    "scan-failed": {
        visualType: "failed",
        visualIcon: "fa-xmark",
        messageClassName: "failed-message",
        labelType: "failed",
        labelIcon: "fa-circle-exclamation",
        labelText: "SCAN FAILED",
        title: "Fingerprint Scan Failed",
        description:
            "We couldn't capture your fingerprint properly. Place your finger completely on the scanner and try again.",
        resultBoxType: "failed",
        resultBoxIcon: "fa-triangle-exclamation",
        resultBoxTitle: "Fingerprint not captured",
        resultBoxDescription:
            "Make sure your finger is properly positioned before scanning again.",
        actionClassName: "fingerprint-try-again-button",
        actionLabel: "Try Again",
        actionIcon: "fa-rotate-right",
        actionIconPosition: "leading",
    },
    "system-error": {
        visualType: "error",
        visualIcon: "fa-triangle-exclamation",
        messageClassName: "failed-message",
        labelType: "failed",
        labelIcon: "fa-circle-exclamation",
        labelText: "SYSTEM ERROR",
        title: "Unable to Process Scan",
        description:
            "The system could not complete the fingerprint verification process. Please try again.",
        resultBoxType: "failed",
        resultBoxIcon: "fa-server",
        resultBoxTitle: "Processing error",
        resultBoxDescription: "No attendance information was changed or recorded.",
        actionClassName: "fingerprint-try-again-button",
        actionLabel: "Try Again",
        actionIcon: "fa-rotate-right",
        actionIconPosition: "leading",
    },
};

/**
 * Renders terminal scan result views for enrollment completion, attendance check-in/out,
 * eligibility denials, and scanner/system errors.
 */
export default function ScanResultStateView({
    scanState,
    eventName,
    attendanceResult,
    feedback,
    onDone,
    onTryAgain,
}) {
    if (scanState === "check-in-success") {
        const studentSuffix = attendanceResult?.studentName
            ? ` for ${attendanceResult.studentName}`
            : "";
        const status = attendanceResult?.attendanceStatus || "—";
        const timeSuffix = attendanceResult?.checkInAt
            ? ` Time: ${new Date(attendanceResult.checkInAt).toLocaleString()}.`
            : "";

        return (
            <ScanResultLayout
                visualType="success"
                visualIcon="fa-right-to-bracket"
                messageClassName="success-message"
                labelType="success"
                labelIcon="fa-circle-check"
                labelText="CHECK-IN RECORDED"
                title="Check-In Successful"
                description={`Attendance IN recorded${studentSuffix} as ${status}.${timeSuffix}`}
                eventName={eventName}
                resultBoxType="success"
                resultBoxIcon="fa-clock"
                resultBoxTitle="Attendance IN recorded"
                resultBoxDescription={`Status: ${status}. Attendance OUT opens when the event ends.`}
                actionClassName="fingerprint-done-button"
                actionLabel="Done"
                actionIcon="fa-arrow-right"
                actionIconPosition="trailing"
                onAction={onDone}
            />
        );
    }

    if (scanState === "check-out-success") {
        const studentSuffix = attendanceResult?.studentName
            ? ` for ${attendanceResult.studentName}`
            : "";
        const status = attendanceResult?.attendanceStatus || "—";
        const checkIn = attendanceResult?.checkInAt
            ? new Date(attendanceResult.checkInAt).toLocaleString()
            : "—";
        const checkOut = attendanceResult?.checkOutAt
            ? new Date(attendanceResult.checkOutAt).toLocaleString()
            : "—";

        return (
            <ScanResultLayout
                visualType="success"
                visualIcon="fa-right-from-bracket"
                messageClassName="success-message"
                labelType="success"
                labelIcon="fa-circle-check"
                labelText="CHECK-OUT RECORDED"
                title="Check-Out Successful"
                description={`Attendance OUT recorded${studentSuffix}. Original check-in status: ${status}.`}
                eventName={eventName}
                resultBoxType="success"
                resultBoxIcon="fa-check-double"
                resultBoxTitle="Attendance completed"
                resultBoxDescription={`Check-in: ${checkIn}. Check-out: ${checkOut}.`}
                actionClassName="fingerprint-done-button"
                actionLabel="Done"
                actionIcon="fa-arrow-right"
                actionIconPosition="trailing"
                onAction={onDone}
            />
        );
    }

    if (scanState === "attendance-completed") {
        return (
            <ScanResultLayout
                visualType="completed"
                visualIcon="fa-check-double"
                labelType="completed"
                labelIcon="fa-circle-check"
                labelText="COMPLETED"
                title="Attendance Already Completed"
                description={
                    feedback || "Attendance record already completed for this event."
                }
                resultBoxType="completed"
                resultBoxIcon="fa-check-double"
                resultBoxTitle="No additional scan required"
                resultBoxDescription="Your existing attendance record will remain unchanged."
                actionClassName="fingerprint-done-button"
                actionLabel="Done"
                actionIcon="fa-arrow-right"
                actionIconPosition="trailing"
                onAction={onDone}
            />
        );
    }

    const config = STATIC_RESULT_CONFIGS[scanState];
    if (!config) return null;

    const actionHandler =
        scanState === "enrollment-success" || scanState === "not-eligible"
            ? onDone
            : onTryAgain;

    return <ScanResultLayout {...config} onAction={actionHandler} />;
}
