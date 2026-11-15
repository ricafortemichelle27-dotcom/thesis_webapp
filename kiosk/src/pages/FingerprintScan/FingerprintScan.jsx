import { useEffect, useRef, useState } from "react";
import {
    useLocation,
    useNavigate,
    useParams,
} from "react-router-dom";

import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";
import {
    buildStudentProfileFromForm,
    fetchKioskEventById,
    normalizeKioskEvent,
    registerStudentCentral,
} from "../../utils/api.js";
import {
    cancelKioskAttendanceScan,
    cancelKioskEnrollment,
    getKioskAttendanceScan,
    getKioskEnrollment,
    startKioskAttendanceScan,
    startKioskEnrollment,
} from "../../utils/kioskScannerApi.js";

import "./FingerprintScan.css";

function parseEventTime(date, time) {
    if (!date || !time) return null;
    const datePart = String(date).match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    const match = String(time).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
    if (!datePart || !match) return null;
    let hour = Number(match[1]);
    const minute = Number(match[2]);
    if (minute > 59 || hour > (match[3] ? 12 : 23) || (match[3] && hour < 1)) return null;
    if (match[3]) hour = (hour % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
    const [year, month, day] = datePart.split("-").map(Number);
    const value = new Date(year, month - 1, day, hour, minute);
    if (value.getFullYear() !== year || value.getMonth() !== month - 1 || value.getDate() !== day) return null;
    return value.getTime();
}

function getAttendanceWindow(event) {
    const date = event?.date || event?.eventDate;
    const regularStart = parseEventTime(date, event?.attendanceStartTime);
    const regularEnd = parseEventTime(date, event?.attendanceEndTime);
    const eventStart = parseEventTime(date, event?.startTime);
    const eventEnd = parseEventTime(date, event?.endTime);
    const lateEnd = parseEventTime(date, event?.lateCutoffTime);
    const valid = [regularStart, regularEnd, eventStart, eventEnd, lateEnd].every(Number.isFinite)
        && regularStart < regularEnd && regularEnd <= eventStart
        && eventStart < lateEnd && lateEnd <= eventEnd;
    return valid ? { regularStart, regularEnd, eventStart, eventEnd, lateEnd } : null;
}

function FingerprintScan() {

    const navigate = useNavigate();
    const location = useLocation();
    const { eventId } = useParams();


    /* =====================================================
       PAGE MODE

       registrationData = fingerprint enrollment
       eventId          = event attendance
    ===================================================== */

    const registrationData =
        location.state?.registrationData || null;

    const studentProfile =
        location.state?.studentProfile ||
        (registrationData ? buildStudentProfileFromForm(registrationData) : null);

    const scanMode = registrationData
        ? "enrollment"
        : eventId
            ? "attendance"
            : "enrollment";


    /* =====================================================
       EVENT DATA
    ===================================================== */

    const [eventData, setEventData] = useState(() =>
        location.state?.event ? normalizeKioskEvent(location.state.event) : null
    );

    useEffect(() => {
        if (scanMode !== "attendance" || !eventId) return;
        const controller = new AbortController();

        fetchKioskEventById(eventId, controller.signal)
            .then((fetchedEvent) => {
                if (fetchedEvent) setEventData(fetchedEvent);
            })
            .catch(() => {});

        return () => controller.abort();
    }, [scanMode, eventId]);


    /* =====================================================
       SCAN STATES

       ENROLLMENT:
       ready
       scanning
       enrollment-success
       scan-failed
       system-error

       ATTENDANCE:
       ready
       scanning
       identified
       checking-eligibility
       check-in-success
       check-out-success
       attendance-completed
       not-eligible
       not-recognized
       scan-failed
       system-error
    ===================================================== */

    const [scanState, setScanState] =
        useState("ready");

    const [scanProgress, setScanProgress] = useState({
        scanCount: 0,
        totalScans: scanMode === "enrollment" ? 3 : 1,
        message: "",
    });
    const [attendanceResult, setAttendanceResult] = useState(null);
    const [feedback, setFeedback] = useState("");
    const attendanceMode = location.state?.attendanceMode || "in";

    const pollTimerRef = useRef(null);
    const activeSessionRef = useRef(null);
    const isMountedRef = useRef(true);


    /* =====================================================
       CLEAR TIMERS & CANCEL ACTIVE SCANNER SESSION
    ===================================================== */

    const clearPolling = () => {
        if (pollTimerRef.current) {
            clearTimeout(pollTimerRef.current);
            pollTimerRef.current = null;
        }
    };

    const stopActiveSession = () => {
        clearPolling();
        const active = activeSessionRef.current;
        if (!active) return;
        activeSessionRef.current = null;
        const cancelFn =
            active.kind === "attendance"
                ? cancelKioskAttendanceScan
                : cancelKioskEnrollment;
        cancelFn(active.id).catch(() => {});
    };


    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            stopActiveSession();
        };
    }, []);


    /* =====================================================
       START SCAN
    ===================================================== */

    const startScan = async () => {
        stopActiveSession();
        setFeedback("");
        setAttendanceResult(null);

        if (scanMode === "enrollment") {
            if (
                !studentProfile?.student_id ||
                !studentProfile?.firstname ||
                !studentProfile?.lastname ||
                !studentProfile?.department
            ) {
                setFeedback("Student registration details are incomplete. Return to Registration and try again.");
                setScanState("system-error");
                return;
            }
        } else {
            const schedule = getAttendanceWindow(eventData);
            if (!eventId || !eventData || !schedule) {
                setFeedback("Event schedule is missing or invalid. Return to Events and choose a configured event.");
                setScanState("system-error");
                return;
            }

            const now = Date.now();
            if (attendanceMode === "out") {
                if (now < schedule.eventEnd) {
                    setFeedback("Attendance OUT opens automatically when the event ends.");
                    setScanState("not-eligible");
                    return;
                }
            } else if (attendanceMode === "late-in") {
                if (now < schedule.eventStart || now >= schedule.lateEnd) {
                    setFeedback("Late attendance window is closed or has not started.");
                    setScanState("not-eligible");
                    return;
                }
            } else if (attendanceMode === "in") {
                if (now < schedule.regularStart || now >= schedule.regularEnd) {
                    setFeedback("Regular Attendance IN window is closed or has not started.");
                    setScanState("not-eligible");
                    return;
                }
            } else {
                setFeedback("Unknown attendance action.");
                setScanState("system-error");
                return;
            }
        }

        const totalScans = scanMode === "enrollment" ? 3 : 1;
        setScanProgress({
            scanCount: 0,
            totalScans,
            message: "Connecting to kiosk fingerprint scanner…",
        });
        setScanState("scanning");

        try {
            const created = scanMode === "enrollment"
                ? await startKioskEnrollment(studentProfile, 2)
                : await startKioskAttendanceScan(Number(eventId), attendanceMode);

            if (!isMountedRef.current) {
                const cancelFn =
                    scanMode === "attendance"
                        ? cancelKioskAttendanceScan
                        : cancelKioskEnrollment;
                cancelFn(created.id).catch(() => {});
                return;
            }

            activeSessionRef.current = { id: created.id, kind: scanMode };

            const pollSession = async () => {
                if (!isMountedRef.current || activeSessionRef.current?.id !== created.id) {
                    return;
                }
                try {
                    const session = scanMode === "enrollment"
                        ? await getKioskEnrollment(created.id)
                        : await getKioskAttendanceScan(created.id);

                    if (!isMountedRef.current || activeSessionRef.current?.id !== created.id) {
                        return;
                    }

                    setScanProgress({
                        scanCount: session.scanCount || 0,
                        totalScans: session.totalScans || totalScans,
                        message: session.message || "",
                    });

                    if (session.status === "complete") {
                        activeSessionRef.current = null;
                        if (scanMode === "enrollment") {
                            registerStudentCentral(studentProfile).catch(() => {});
                            setScanState("enrollment-success");
                            return;
                        }

                        const attendance = session.attendance || null;
                        setAttendanceResult(attendance);
                        if (attendance?.alreadyCompleted) {
                            setFeedback(session.message || "Attendance already recorded for this event.");
                            setScanState("attendance-completed");
                        } else if (attendanceMode === "out") {
                            setScanState("check-out-success");
                        } else {
                            setScanState("check-in-success");
                        }
                        return;
                    }

                    if (session.status === "failed") {
                        activeSessionRef.current = null;
                        const message = session.error || session.message || "Fingerprint scan failed.";
                        setFeedback(message);

                        if (scanMode === "attendance") {
                            if (session.errorCode === "NOT_RECOGNIZED") {
                                setScanState("not-recognized");
                            } else if (session.errorCode === "NOT_ELIGIBLE") {
                                setScanState("not-eligible");
                            } else {
                                setScanState("scan-failed");
                            }
                        } else {
                            setScanState(
                                /already enrolled|already has that finger|usable fingerprint|not match|cancelled/i.test(message)
                                    ? "scan-failed"
                                    : "system-error"
                            );
                        }
                        return;
                    }

                    if (session.status === "cancelled") {
                        activeSessionRef.current = null;
                        setScanState("ready");
                        return;
                    }

                    if (scanMode === "attendance") {
                        if (session.status === "identified") {
                            setScanState("identified");
                        } else if (session.status === "checking-eligibility") {
                            setScanState("checking-eligibility");
                        } else {
                            setScanState("scanning");
                        }
                    }

                    pollTimerRef.current = setTimeout(pollSession, 350);
                } catch (pollError) {
                    if (!isMountedRef.current || activeSessionRef.current?.id !== created.id) {
                        return;
                    }
                    activeSessionRef.current = null;
                    setFeedback(pollError.message || "Lost connection to kiosk fingerprint service.");
                    setScanState("system-error");
                }
            };

            pollTimerRef.current = setTimeout(pollSession, 350);
        } catch (startError) {
            if (!isMountedRef.current) return;
            setFeedback(startError.message || "Unable to start kiosk fingerprint scanner.");
            setScanState("system-error");
        }
    };

    /* =====================================================
       CANCEL
    ===================================================== */

    const cancelScan = () => {

        stopActiveSession();

        setScanState("ready");
    };


    /* =====================================================
       TRY AGAIN
    ===================================================== */

    const tryAgain = () => {

        stopActiveSession();
        setFeedback("");

        setScanState("ready");
    };


    /* =====================================================
       DONE
    ===================================================== */

    const handleDone = () => {

        stopActiveSession();


        if (scanMode === "enrollment") {

            navigate("/", {
                replace: true,
            });

            return;
        }


        if (eventId) {

            navigate(
                `/events/${eventId}/access`,
                {
                    replace: true,
                    state: { event: eventData },
                }
            );

            return;
        }


        navigate("/", {
            replace: true,
        });
    };


    /* =====================================================
       BACK
    ===================================================== */

    const handleBack = () => {

        if (
            scanState === "scanning" ||
            scanState === "identified" ||
            scanState ===
                "checking-eligibility"
        ) {

            cancelScan();

            return;
        }


        navigate(-1);
    };


    /* =====================================================
       PAGE TEXT
    ===================================================== */

    const getSubtitle = () => {

        if (scanMode === "attendance") {

            return attendanceMode === "out"
                ? "Attendance OUT — scan your fingerprint to check out."
                : attendanceMode === "late-in"
                    ? "Late Attendance IN — scan your fingerprint to check in."
                    : "Attendance IN — scan your fingerprint to check in.";
        }


        return "Enroll your fingerprint to complete registration.";
    };


    /* =====================================================
       EVENT NAME

       Only displayed if event data was actually passed.
    ===================================================== */

    const getEventName = () => {

        if (!eventData) {
            return "";
        }


        return (
            eventData.title ||
            eventData.name ||
            ""
        );
    };


    /* =====================================================
       SCANNER VISUAL
    ===================================================== */

    const ScannerVisual = ({
        type = "default",
        icon = "fa-fingerprint",
        scanning = false,
    }) => {

        return (

            <div
                className={
                    `fingerprint-scanner-area ${type}`
                }
            >

                <div
                    className="
                        fingerprint-ring
                        fingerprint-ring-outer
                    "
                ></div>


                <div
                    className="
                        fingerprint-ring
                        fingerprint-ring-middle
                    "
                ></div>


                <div className="fingerprint-icon-container">

                    <i
                        className={
                            `fa-solid ${icon}`
                        }
                    ></i>

                </div>


                {scanning && (

                    <div className="fingerprint-scan-line"></div>

                )}

            </div>
        );
    };


    /* =====================================================
       READY
    ===================================================== */

    const renderReadyState = () => (

        <div className="fingerprint-state">

            <ScannerVisual />


            <div className="fingerprint-message">

                <div className="fingerprint-status-label ready">

                    <span className="fingerprint-status-dot"></span>

                    READY

                </div>


                <h2>
                    Ready to Scan
                </h2>


                <p>
                    Place your finger properly on the
                    fingerprint scanner, then press the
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
                onClick={startScan}
            >

                <i className="fa-solid fa-fingerprint"></i>

                <span>
                    Start Fingerprint Scan
                </span>

                <i className="fa-solid fa-arrow-right"></i>

            </button>

        </div>
    );


    /* =====================================================
       SCANNING
    ===================================================== */

    const renderScanningState = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="scanning"
                scanning={true}
            />


            <div className="fingerprint-message">

                <div className="fingerprint-status-label scanning">

                    <span className="fingerprint-status-dot"></span>

                    SCANNING

                </div>


                <h2>
                    Scanning...
                </h2>


                <p>
                    {scanProgress.message ||
                        "Keep your finger steady on the scanner while the system captures your fingerprint."}
                </p>

            </div>


            <div className="fingerprint-waiting-box">

                <div className="fingerprint-loader"></div>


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
                onClick={cancelScan}
            >
                Cancel Scan
            </button>

        </div>
    );


    /* =====================================================
       IDENTIFIED
    ===================================================== */

    const renderIdentifiedState = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="processing"
                icon="fa-user-check"
            />


            <div className="fingerprint-message">

                <div className="fingerprint-status-label processing">

                    <span className="fingerprint-status-dot"></span>

                    IDENTIFIED

                </div>


                <h2>
                    Fingerprint Identified
                </h2>


                <p>
                    Your fingerprint was recognized.
                    The system is now verifying your
                    event eligibility.
                </p>

            </div>


            <div className="fingerprint-waiting-box">

                <div className="fingerprint-loader"></div>

                <div>

                    <strong>
                        Verifying student record
                    </strong>

                    <p>
                        Please wait while your information
                        is being checked.
                    </p>

                </div>

            </div>

        </div>
    );


    /* =====================================================
       CHECKING ELIGIBILITY
    ===================================================== */

    const renderCheckingEligibilityState = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="processing"
                icon="fa-user-shield"
            />


            <div className="fingerprint-message">

                <div className="fingerprint-status-label processing">

                    <span className="fingerprint-status-dot"></span>

                    VERIFYING

                </div>


                <h2>
                    Checking Eligibility
                </h2>


                <p>
                    The system is checking whether you
                    are eligible to attend this event.
                </p>

            </div>


            <div className="fingerprint-waiting-box">

                <div className="fingerprint-loader"></div>

                <div>

                    <strong>
                        Checking event eligibility
                    </strong>

                    <p>
                        Please wait for the attendance result.
                    </p>

                </div>

            </div>

        </div>
    );


    /* =====================================================
       ENROLLMENT SUCCESS
    ===================================================== */

    const renderEnrollmentSuccess = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="success"
                icon="fa-check"
            />


            <div className="fingerprint-message success-message">

                <div className="fingerprint-status-label success">

                    <i className="fa-solid fa-circle-check"></i>

                    SUCCESS

                </div>


                <h2>
                    Fingerprint Enrollment Successful
                </h2>


                <p>
                    Your fingerprint has been successfully
                    registered.
                </p>

            </div>


            <div className="fingerprint-result-box success">

                <div className="fingerprint-result-icon">

                    <i className="fa-solid fa-check"></i>

                </div>


                <div>

                    <strong>
                        Registration completed
                    </strong>

                    <p>
                        Your fingerprint enrollment was
                        completed successfully.
                    </p>

                </div>

            </div>


            <button
                className="fingerprint-done-button"
                type="button"
                onClick={handleDone}
            >

                <span>
                    Done
                </span>

                <i className="fa-solid fa-arrow-right"></i>

            </button>

        </div>
    );


    /* =====================================================
       CHECK-IN SUCCESS
    ===================================================== */

    const renderCheckInSuccess = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="success"
                icon="fa-right-to-bracket"
            />


            <div className="fingerprint-message success-message">

                <div className="fingerprint-status-label success">

                    <i className="fa-solid fa-circle-check"></i>

                    CHECK-IN RECORDED

                </div>


                <h2>
                    Check-In Successful
                </h2>


                <p>
                    Attendance IN recorded{attendanceResult?.studentName ? ` for ${attendanceResult.studentName}` : ""} as {attendanceResult?.attendanceStatus || "—"}.
                    {attendanceResult?.checkInAt && ` Time: ${new Date(attendanceResult.checkInAt).toLocaleString()}.`}
                </p>

            </div>


            {getEventName() && (

                <div className="fingerprint-event-box">

                    <span>
                        Event
                    </span>

                    <strong>
                        {getEventName()}
                    </strong>

                </div>

            )}


            <div className="fingerprint-result-box success">

                <div className="fingerprint-result-icon">

                    <i className="fa-solid fa-clock"></i>

                </div>


                <div>

                    <strong>
                        Attendance IN recorded
                    </strong>

                    <p>
                        Status: {attendanceResult?.attendanceStatus || "—"}. Attendance OUT opens when the event ends.
                    </p>

                </div>

            </div>


            <button
                className="fingerprint-done-button"
                type="button"
                onClick={handleDone}
            >

                <span>
                    Done
                </span>

                <i className="fa-solid fa-arrow-right"></i>

            </button>

        </div>
    );


    /* =====================================================
       CHECK-OUT SUCCESS
    ===================================================== */

    const renderCheckOutSuccess = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="success"
                icon="fa-right-from-bracket"
            />


            <div className="fingerprint-message success-message">

                <div className="fingerprint-status-label success">

                    <i className="fa-solid fa-circle-check"></i>

                    CHECK-OUT RECORDED

                </div>


                <h2>
                    Check-Out Successful
                </h2>


                <p>
                    Attendance OUT recorded{attendanceResult?.studentName ? ` for ${attendanceResult.studentName}` : ""}. Original check-in status: {attendanceResult?.attendanceStatus || "—"}.
                </p>

            </div>


            {getEventName() && (

                <div className="fingerprint-event-box">

                    <span>
                        Event
                    </span>

                    <strong>
                        {getEventName()}
                    </strong>

                </div>

            )}


            <div className="fingerprint-result-box success">

                <div className="fingerprint-result-icon">

                    <i className="fa-solid fa-check-double"></i>

                </div>


                <div>

                    <strong>
                        Attendance completed
                    </strong>

                    <p>
                        Check-in: {attendanceResult?.checkInAt ? new Date(attendanceResult.checkInAt).toLocaleString() : "—"}.
                        Check-out: {attendanceResult?.checkOutAt ? new Date(attendanceResult.checkOutAt).toLocaleString() : "—"}.
                    </p>

                </div>

            </div>


            <button
                className="fingerprint-done-button"
                type="button"
                onClick={handleDone}
            >

                <span>
                    Done
                </span>

                <i className="fa-solid fa-arrow-right"></i>

            </button>

        </div>
    );


    /* =====================================================
       ATTENDANCE ALREADY COMPLETED
    ===================================================== */

    const renderAttendanceCompleted = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="completed"
                icon="fa-check-double"
            />


            <div className="fingerprint-message">

                <div className="fingerprint-status-label completed">

                    <i className="fa-solid fa-circle-check"></i>

                    COMPLETED

                </div>


                <h2>
                    Attendance Already Completed
                </h2>


                <p>
                    {feedback || "Attendance record already completed for this event."}
                </p>

            </div>


            <div className="fingerprint-result-box completed">

                <div className="fingerprint-result-icon">

                    <i className="fa-solid fa-check-double"></i>

                </div>


                <div>

                    <strong>
                        No additional scan required
                    </strong>

                    <p>
                        Your existing attendance record will remain unchanged.
                    </p>

                </div>

            </div>


            <button
                className="fingerprint-done-button"
                type="button"
                onClick={handleDone}
            >

                <span>
                    Done
                </span>

                <i className="fa-solid fa-arrow-right"></i>

            </button>

        </div>
    );


    /* =====================================================
       NOT ELIGIBLE
    ===================================================== */

    const renderNotEligible = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="warning"
                icon="fa-user-lock"
            />


            <div className="fingerprint-message warning-message">

                <div className="fingerprint-status-label warning">

                    <i className="fa-solid fa-triangle-exclamation"></i>

                    NOT ELIGIBLE

                </div>


                <h2>
                    Not Eligible for This Event
                </h2>


                <p>
                    Your fingerprint was recognized, but
                    your student record does not meet the
                    eligibility requirements for this event.
                </p>

            </div>


            <div className="fingerprint-result-box warning">

                <div className="fingerprint-result-icon">

                    <i className="fa-solid fa-ban"></i>

                </div>


                <div>

                    <strong>
                        Attendance not recorded
                    </strong>

                    <p>
                        No check-in or check-out record
                        was created.
                    </p>

                </div>

            </div>


            <button
                className="fingerprint-secondary-button"
                type="button"
                onClick={handleDone}
            >
                Return to Event
            </button>

        </div>
    );


    /* =====================================================
       NOT RECOGNIZED
    ===================================================== */

    const renderNotRecognized = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="failed"
                icon="fa-fingerprint"
            />


            <div className="fingerprint-message failed-message">

                <div className="fingerprint-status-label failed">

                    <i className="fa-solid fa-circle-exclamation"></i>

                    NOT RECOGNIZED

                </div>


                <h2>
                    Fingerprint Not Recognized
                </h2>


                <p>
                    The scanned fingerprint could not be
                    matched with a registered student.
                </p>

            </div>


            <div className="fingerprint-result-box failed">

                <div className="fingerprint-result-icon">

                    <i className="fa-solid fa-user-xmark"></i>

                </div>


                <div>

                    <strong>
                        Student not identified
                    </strong>

                    <p>
                        Make sure you are registered and
                        try scanning your fingerprint again.
                    </p>

                </div>

            </div>


            <button
                className="fingerprint-try-again-button"
                type="button"
                onClick={tryAgain}
            >

                <i className="fa-solid fa-rotate-right"></i>

                <span>
                    Try Again
                </span>

            </button>

        </div>
    );


    /* =====================================================
       SCAN FAILED
    ===================================================== */

    const renderScanFailed = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="failed"
                icon="fa-xmark"
            />


            <div className="fingerprint-message failed-message">

                <div className="fingerprint-status-label failed">

                    <i className="fa-solid fa-circle-exclamation"></i>

                    SCAN FAILED

                </div>


                <h2>
                    Fingerprint Scan Failed
                </h2>


                <p>
                    We couldn't capture your fingerprint
                    properly. Place your finger completely
                    on the scanner and try again.
                </p>

            </div>


            <div className="fingerprint-result-box failed">

                <div className="fingerprint-result-icon">

                    <i className="fa-solid fa-triangle-exclamation"></i>

                </div>


                <div>

                    <strong>
                        Fingerprint not captured
                    </strong>

                    <p>
                        Make sure your finger is properly
                        positioned before scanning again.
                    </p>

                </div>

            </div>


            <button
                className="fingerprint-try-again-button"
                type="button"
                onClick={tryAgain}
            >

                <i className="fa-solid fa-rotate-right"></i>

                <span>
                    Try Again
                </span>

            </button>

        </div>
    );


    /* =====================================================
       SYSTEM ERROR
    ===================================================== */

    const renderSystemError = () => (

        <div className="fingerprint-state">

            <ScannerVisual
                type="error"
                icon="fa-triangle-exclamation"
            />


            <div className="fingerprint-message failed-message">

                <div className="fingerprint-status-label failed">

                    <i className="fa-solid fa-circle-exclamation"></i>

                    SYSTEM ERROR

                </div>


                <h2>
                    Unable to Process Scan
                </h2>


                <p>
                    The system could not complete the
                    fingerprint verification process.
                    Please try again.
                </p>

            </div>


            <div className="fingerprint-result-box failed">

                <div className="fingerprint-result-icon">

                    <i className="fa-solid fa-server"></i>

                </div>


                <div>

                    <strong>
                        Processing error
                    </strong>

                    <p>
                        No attendance information was
                        changed or recorded.
                    </p>

                </div>

            </div>


            <button
                className="fingerprint-try-again-button"
                type="button"
                onClick={tryAgain}
            >

                <i className="fa-solid fa-rotate-right"></i>

                <span>
                    Try Again
                </span>

            </button>

        </div>
    );


    /* =====================================================
       DISPLAY STATE
    ===================================================== */

    const renderScanState = () => {

        switch (scanState) {

            case "scanning":
                return renderScanningState();

            case "identified":
                return renderIdentifiedState();

            case "checking-eligibility":
                return renderCheckingEligibilityState();

            case "enrollment-success":
                return renderEnrollmentSuccess();

            case "check-in-success":
                return renderCheckInSuccess();

            case "check-out-success":
                return renderCheckOutSuccess();

            case "attendance-completed":
                return renderAttendanceCompleted();

            case "not-eligible":
                return renderNotEligible();

            case "not-recognized":
                return renderNotRecognized();

            case "scan-failed":
                return renderScanFailed();

            case "system-error":
                return renderSystemError();

            default:
                return renderReadyState();
        }
    };


    /* =====================================================
       PAGE
    ===================================================== */

    return (

        <div className="fingerprint-app">


            <div
                className="fingerprint-background"
                style={{
                    backgroundImage:
                        `url(${backgroundImage})`,
                }}
            ></div>


            <div className="fingerprint-background-overlay"></div>


            <div className="fingerprint-page">


                <main className="fingerprint-content">


                    <div className="fingerprint-top">


                        <button
                            className="fingerprint-back-button"
                            type="button"
                            aria-label="Go back"
                            onClick={handleBack}
                        >

                            <i className="fa-solid fa-arrow-left"></i>

                        </button>


                        <div className="fingerprint-school-brand">


                            <img
                                src={wisLogo}
                                alt="Westmead International School Logo"
                                className="fingerprint-school-logo"
                            />


                            <div className="fingerprint-school-text">

                                <div className="fingerprint-westmead">
                                    WESTMEAD
                                </div>

                                <div className="fingerprint-international">
                                    INTERNATIONAL SCHOOL
                                </div>

                            </div>


                        </div>


                    </div>


                    <section className="fingerprint-card">


                        <div className="fingerprint-title-row">

                            <span className="fingerprint-title-line"></span>

                            <h1>
                                FINGERPRINT SCAN
                            </h1>

                            <span className="fingerprint-title-line"></span>

                        </div>


                        <p className="fingerprint-subtitle">
                            {getSubtitle()}
                        </p>


                        {feedback && scanState !== "ready" && scanState !== "attendance-completed" && (
                            <p role="alert" style={{ textAlign: "center", padding: "10px 16px" }}>{feedback}</p>
                        )}

                        {renderScanState()}


                    </section>


                    <div className="fingerprint-bottom-space"></div>


                </main>


            </div>


        </div>
    );
}


export default FingerprintScan;