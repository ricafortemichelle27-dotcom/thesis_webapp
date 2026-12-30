import { useEffect, useState } from "react";
import { FontAwesomeIcon, faFilePdf } from "../../../utils/icons.js";
import { apiBaseUrl, apiUrl } from "../../../utils/api.js";
import PdfCanvasViewer from "../../../components/PdfViewer/PdfCanvasViewer.jsx";
import PdfLightboxModal from "../../../components/PdfViewer/PdfLightboxModal.jsx";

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

/**
 * Interactive View PDF cell with native pdf.js canvas rendering:
 * - Hover opens a slow, smooth inline PDF page preview and closes on mouse leave
 * - Click pins the preview until dismissed (click again, ×, outside click, or Esc)
 * - Expand opens a full-screen native lightbox viewer (no browser iframe chrome)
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
  const [pageCount, setPageCount] = useState(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const fileUrl = resolvePdfUrl(eventId, docType, fileName);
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
            {pageCount && (
              <span className="pdf-popover-filename">
                {pageCount} {pageCount === 1 ? "page" : "pages"}
              </span>
            )}
          </div>

          <div className="pdf-popover-actions">
            <button
              type="button"
              className="pdf-popover-open-btn"
              onClick={() => {
                setIsHovered(false);
                onClosePin();
                setIsLightboxOpen(true);
              }}
            >
              Expand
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
            <PdfCanvasViewer
              url={fileUrl}
              onDocumentInfo={({ numPages }) => setPageCount(numPages)}
            />
          )}
        </div>
      </div>

      <PdfLightboxModal
        isOpen={isLightboxOpen}
        title={label}
        url={fileUrl}
        onClose={() => setIsLightboxOpen(false)}
      />
    </div>
  );
}

export default PdfPreviewCell;
