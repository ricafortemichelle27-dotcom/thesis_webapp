import { useEffect, useState } from "react";
import "./AttendanceToast.css";

const EXIT_ANIMATION_MS = 320;

const ICON_BY_VARIANT = {
  "check-in": "fa-solid fa-circle-check",
  "check-out": "fa-solid fa-right-from-bracket",
  already: "fa-solid fa-circle-info",
  error: "fa-solid fa-circle-exclamation",
};

/**
 * Fixed top-center notification banner that slides in smoothly, displays for
 * durationMs (default 4s) with a subtle progress bar, then slides back out.
 */
export default function AttendanceToast({ toast, onDismiss }) {
  const [renderedToast, setRenderedToast] = useState(null);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (!toast) {
      return undefined;
    }

    setRenderedToast(toast);
    setIsExiting(false);

    const durationMs = toast.durationMs || 4000;
    const exitTimer = window.setTimeout(() => {
      setIsExiting(true);
    }, durationMs);

    const removeTimer = window.setTimeout(() => {
      setRenderedToast((current) => (current?.id === toast.id ? null : current));
      setIsExiting(false);
      onDismiss?.(toast.id);
    }, durationMs + EXIT_ANIMATION_MS);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
    };
  }, [toast, onDismiss]);

  if (!renderedToast) {
    return null;
  }

  const variant = ICON_BY_VARIANT[renderedToast.variant]
    ? renderedToast.variant
    : "check-in";
  const iconClass = ICON_BY_VARIANT[variant];
  const durationMs = renderedToast.durationMs || 4000;

  return (
    <div
      key={renderedToast.id}
      className={`attendance-toast variant-${variant} ${isExiting ? "is-exiting" : ""}`}
      role="status"
      aria-live="polite"
      style={{ "--toast-duration": `${durationMs}ms` }}
    >
      <div className="attendance-toast-icon" aria-hidden="true">
        <i className={iconClass} />
      </div>

      <div className="attendance-toast-body">
        <span className="attendance-toast-title">{renderedToast.title}</span>
        {renderedToast.studentName && (
          <strong className="attendance-toast-name">{renderedToast.studentName}</strong>
        )}
        {renderedToast.subtitle && (
          <span className="attendance-toast-subtitle">{renderedToast.subtitle}</span>
        )}
      </div>

      <div className="attendance-toast-progress" aria-hidden="true" />
    </div>
  );
}
