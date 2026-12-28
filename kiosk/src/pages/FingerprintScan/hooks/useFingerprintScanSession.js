import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import {
    buildStudentProfileFromForm,
    fetchKioskEventById,
    normalizeKioskEvent,
    registerStudentCentral,
} from "../../../utils/api.js";
import {
    cancelKioskAttendanceScan,
    cancelKioskEnrollment,
    startKioskAttendanceScan,
    startKioskEnrollment,
    subscribeKioskSession,
} from "../../../utils/kioskScannerApi.js";
import { useCoalescedTask, useLiveUpdates } from "../../../utils/liveUpdates.js";
import {
    resolveFailedScanState,
    validateScanPreconditions,
} from "../utils/attendanceWindow.js";

const ACTIVE_SCAN_STATES = new Set([
    "scanning",
    "identified",
    "checking-eligibility",
]);

/**
 * Coordinates kiosk fingerprint enrollment and event attendance scanning sessions
 * alongside live event updates.
 */
export function useFingerprintScanSession() {
    const navigate = useNavigate();
    const location = useLocation();
    const { eventId } = useParams();

    const registrationData = location.state?.registrationData || null;
    const studentProfile =
        location.state?.studentProfile ||
        (registrationData ? buildStudentProfileFromForm(registrationData) : null);

    const scanMode = registrationData
        ? "enrollment"
        : eventId
            ? "attendance"
            : "enrollment";

    const [scanState, setScanState] = useState("ready");
    const [eventData, setEventData] = useState(() =>
        location.state?.event ? normalizeKioskEvent(location.state.event) : null
    );
    const [scanProgress, setScanProgress] = useState({
        scanCount: 0,
        totalScans: scanMode === "enrollment" ? 3 : 1,
        message: "",
    });
    const [attendanceResult, setAttendanceResult] = useState(null);
    const [feedback, setFeedback] = useState("");
    const attendanceMode = location.state?.attendanceMode || "in";

    const unsubscribeSessionRef = useRef(null);
    const activeSessionRef = useRef(null);
    const isMountedRef = useRef(true);
    const scanStateRef = useRef(scanState);

    useEffect(() => {
        scanStateRef.current = scanState;
    }, [scanState]);

    const loadEventData = useCoalescedTask(async (signal) => {
        if (scanMode !== "attendance" || !eventId) return;

        try {
            const fetchedEvent = await fetchKioskEventById(eventId, signal);
            if (fetchedEvent) setEventData(fetchedEvent);
        } catch (error) {
            if (error?.name === "AbortError") return;
            if (error?.status === 404 && scanStateRef.current === "ready") {
                navigate("/events", { replace: true });
            }
        }
    });

    useEffect(() => {
        void loadEventData();
    }, [loadEventData, scanMode, eventId]);

    const handleLiveEventUpdate = useCallback(
        (payload) => {
            if (scanMode !== "attendance" || !eventId) return;
            if (
                payload?.topic === "*" ||
                !payload?.entityId ||
                Number(payload.entityId) === Number(eventId)
            ) {
                void loadEventData();
            }
        },
        [eventId, loadEventData, scanMode]
    );

    useLiveUpdates(["events"], handleLiveEventUpdate);

    const clearSessionSubscription = useCallback(() => {
        if (unsubscribeSessionRef.current) {
            unsubscribeSessionRef.current();
            unsubscribeSessionRef.current = null;
        }
    }, []);

    const stopActiveSession = useCallback(() => {
        clearSessionSubscription();
        const active = activeSessionRef.current;
        if (!active) return;
        activeSessionRef.current = null;
        const cancelFn =
            active.kind === "attendance"
                ? cancelKioskAttendanceScan
                : cancelKioskEnrollment;
        cancelFn(active.id).catch(() => {});
    }, [clearSessionSubscription]);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            stopActiveSession();
        };
    }, [stopActiveSession]);

    const startScan = async () => {
        stopActiveSession();
        setFeedback("");
        setAttendanceResult(null);

        const check = validateScanPreconditions({
            scanMode,
            studentProfile,
            eventId,
            eventData,
            attendanceMode,
        });
        if (!check.ok) {
            setFeedback(check.feedback);
            setScanState(check.state);
            return;
        }

        const totalScans = scanMode === "enrollment" ? 3 : 1;
        setScanProgress({
            scanCount: 0,
            totalScans,
            message: "Connecting to kiosk fingerprint scanner…",
        });
        setScanState("scanning");

        try {
            const created =
                scanMode === "enrollment"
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

            const applySessionUpdate = (session) => {
                if (!isMountedRef.current || activeSessionRef.current?.id !== created.id) {
                    return;
                }

                setScanProgress({
                    scanCount: session.scanCount || 0,
                    totalScans: session.totalScans || totalScans,
                    message: session.message || "",
                });

                if (session.status === "complete") {
                    clearSessionSubscription();
                    activeSessionRef.current = null;
                    if (scanMode === "enrollment") {
                        registerStudentCentral(studentProfile).catch(() => {});
                        setScanState("enrollment-success");
                        return;
                    }

                    const attendance = session.attendance || null;
                    setAttendanceResult(attendance);
                    if (attendance?.alreadyCompleted) {
                        setFeedback(
                            session.message || "Attendance already recorded for this event."
                        );
                        setScanState("attendance-completed");
                    } else if (attendanceMode === "out") {
                        setScanState("check-out-success");
                    } else {
                        setScanState("check-in-success");
                    }
                    return;
                }

                if (session.status === "failed") {
                    clearSessionSubscription();
                    activeSessionRef.current = null;
                    const message =
                        session.error || session.message || "Fingerprint scan failed.";
                    setFeedback(message);
                    setScanState(
                        resolveFailedScanState({
                            scanMode,
                            errorCode: session.errorCode,
                            message,
                        })
                    );
                    return;
                }

                if (session.status === "cancelled") {
                    clearSessionSubscription();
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
            };

            applySessionUpdate(created);

            if (
                created.status !== "complete" &&
                created.status !== "failed" &&
                created.status !== "cancelled"
            ) {
                unsubscribeSessionRef.current = subscribeKioskSession(scanMode, created.id, {
                    onUpdate: applySessionUpdate,
                    onError: (streamError) => {
                        if (
                            !isMountedRef.current ||
                            activeSessionRef.current?.id !== created.id
                        ) {
                            return;
                        }
                        clearSessionSubscription();
                        activeSessionRef.current = null;
                        setFeedback(
                            streamError.message ||
                                "Lost connection to kiosk fingerprint service."
                        );
                        setScanState("system-error");
                    },
                });
            }
        } catch (startError) {
            if (!isMountedRef.current) return;
            setFeedback(startError.message || "Unable to start kiosk fingerprint scanner.");
            setScanState("system-error");
        }
    };

    const cancelScan = () => {
        stopActiveSession();
        setScanState("ready");
    };

    const tryAgain = () => {
        stopActiveSession();
        setFeedback("");
        setScanState("ready");
    };

    const handleDone = () => {
        stopActiveSession();

        if (scanMode === "enrollment") {
            navigate("/", { replace: true });
            return;
        }

        if (eventId) {
            navigate(`/events/${eventId}/access`, {
                replace: true,
                state: { event: eventData },
            });
            return;
        }

        navigate("/", { replace: true });
    };

    const handleBack = () => {
        if (ACTIVE_SCAN_STATES.has(scanState)) {
            cancelScan();
            return;
        }
        navigate(-1);
    };

    return {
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
    };
}
