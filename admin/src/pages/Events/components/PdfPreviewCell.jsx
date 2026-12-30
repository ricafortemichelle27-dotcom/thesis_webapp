import { useEffect, useState } from "react";
import { FontAwesomeIcon, faFilePdf } from "../../../utils/icons.js";
import { apiBaseUrl, apiUrl } from "../../../utils/api.js";

function resolvePdfUrl(eventId, docType, fileName) {
  if (!fileName || fileName === "—") {
    return "";
  }
  if (eventId && docType) {
    return apiUrl(`/api/events/${eventId}/document/${docType}`);
  }
  const value = String(fileName);
  if (value.startsWith("http")) {
    return value;
  }
  return `${apiBaseUrl}${value.startsWith("/") ? "" : "/uploads/"}${value}`;
}

function getDisplayFileName(fileName, fallback) {
  if (!fileName || fileName === "—") {
    return fallback;
  }
  const raw = String(fileName).split("/").pop() || fallback;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * Interactive View PDF cell matching EligibleParticipantsCell:
 * - Hover opens a slow, smooth inline PDF preview and closes on mouse leave
 * - Click opens/pins the preview until dismissed (click again, ×, outside click, or Esc)
 */
function PdfPreviewCell({
  eventId,
  docType,
  label,
  fileName,
  isPinned,
  onTogglePin,
  onClosePin,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  const fileUrl = resolvePdfUrl(eventId, docType, fileName);
  const previewUrl = fileUrl ? `${fileUrl}#toolbar=0&navpanes=0&view=FitH` : "";
  const displayName = getDisplayFileName(fileName, label);
  const isOpen = isHovered || isPinned;

  useEffect(() => {
    if (isOpen && !hasOpened) {
      setHasOpened(true);
    }
  }, [isOpen, hasOpened]);

  if (!fileUrl) {
    return <span className="pdf-empty-dash">—</span>;
  }

  return (
    <div
      className="pdf-popover-wrapper"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <button
        type="button"
        className={`pdf-btn ${isOpen ? "is-open" : ""} ${isPinned ? "is-pinned" : ""}`}
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation();
          onTogglePin();
        }}
      >
        <FontAwesomeIcon icon={faFilePdf} />
        <span>View PDF</span>
      </button>

      <div
        className={`pdf-popover ${isOpen ? "is-open" : ""} ${isPinned ? "is-pinned" : ""}`}
        role="dialog"
        aria-label={`${label} preview`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pdf-popover-header">
          <div className="pdf-popover-title">
            <strong>{label}</strong>
            <span className="pdf-popover-filename" title={displayName}>
              {displayName}
            </span>
          </div>

          <div className="pdf-popover-actions">
            <button
              type="button"
              className="pdf-popover-open-btn"
              onClick={() => window.open(fileUrl, "_blank", "noopener,noreferrer")}
            >
              Open
            </button>
            {isPinned && (
              <button
                type="button"
                className="programs-popover-close"
                aria-label="Close PDF preview"
                onClick={onClosePin}
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="pdf-popover-body">
          {hasOpened && (
            <iframe
              title={`${label} preview`}
              src={previewUrl}
              className="pdf-popover-frame"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default PdfPreviewCell;
