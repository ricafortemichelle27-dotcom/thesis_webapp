import AttendanceToast from "../AttendanceToast/AttendanceToast.jsx";
import { useBackgroundAttendance } from "./useBackgroundAttendance.js";

/**
 * Persistent root-level component that keeps fingerprint attendance active in the
 * background and renders the 4-second top slide notification across all kiosk pages.
 */
export default function BackgroundAttendanceOverlay() {
  const { toast, dismissToast } = useBackgroundAttendance();
  return <AttendanceToast toast={toast} onDismiss={dismissToast} />;
}
