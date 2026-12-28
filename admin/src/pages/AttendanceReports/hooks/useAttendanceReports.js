import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCurrentUser } from "../../../utils/cookiesUtils.js";
import { apiUrl } from "../../../utils/api.js";
import {
  createCoalescedTask,
  subscribeAuthUserUpdated,
  useLiveUpdates,
} from "../../../utils/liveUpdates.js";
import { computeAttendanceSummary } from "../utils/attendanceFormatters.js";

/**
 * Loads event attendance reports with role checks, modal selection preservation, and SSE sync.
 */
export function useAttendanceReports() {
  const [selectedReport, setSelectedReport] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [user, setUser] = useState(() => getCurrentUser());
  const userRole = user?.role;

  const isSystemAdmin =
    userRole === "system-admin" ||
    userRole === "system_admin";

  const isEventAdmin =
    userRole === "event-admin" ||
    userRole === "event_admin";

  const canAccess = isSystemAdmin || isEventAdmin;

  const userIdRef = useRef(user?.id);
  userIdRef.current = user?.id;
  const canAccessRef = useRef(canAccess);
  canAccessRef.current = canAccess;

  useEffect(() => {
    return subscribeAuthUserUpdated((nextUser) => {
      setUser(nextUser || getCurrentUser());
    });
  }, []);

  const fetchAttendanceReports = useMemo(
    () =>
      createCoalescedTask(async ({ silent = false } = {}) => {
        if (!canAccessRef.current) {
          setIsLoading(false);
          return;
        }

        try {
          if (!silent) {
            setIsLoading(true);
            setLoadError("");
          }

          const activeUserId = userIdRef.current;
          const query = activeUserId ? `?requested_by_user_id=${activeUserId}` : "";
          const response = await fetch(apiUrl(`/api/events/attendance-reports${query}`));
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Failed to load attendance reports.");
          }

          const nextReports = Array.isArray(data.reports) ? data.reports : [];
          setLoadError("");
          setAttendanceRecords(nextReports);
          setSelectedReport((prev) =>
            prev ? nextReports.find((report) => Number(report.id) === Number(prev.id)) || null : null
          );
        } catch (error) {
          if (!silent) {
            setAttendanceRecords([]);
            setLoadError(error.message || "Unable to load attendance reports.");
          }
        } finally {
          if (!silent) {
            setIsLoading(false);
          }
        }
      }),
    []
  );

  useEffect(() => {
    void fetchAttendanceReports({ silent: false });
  }, [fetchAttendanceReports, isEventAdmin, isSystemAdmin, user?.id]);

  const handleAttendanceLiveUpdate = useCallback(() => {
    if (canAccessRef.current) {
      void fetchAttendanceReports({ silent: true });
    }
  }, [fetchAttendanceReports]);

  useLiveUpdates(
    ["attendance", "events", "students", "users"],
    handleAttendanceLiveUpdate
  );

  const summary = useMemo(
    () => computeAttendanceSummary(attendanceRecords),
    [attendanceRecords]
  );

  return {
    selectedReport,
    attendanceRecords,
    isLoading,
    loadError,
    isSystemAdmin,
    isEventAdmin,
    canAccess,
    summary,
    openPreview: (record) => setSelectedReport(record),
    closePreview: () => setSelectedReport(null),
  };
}
