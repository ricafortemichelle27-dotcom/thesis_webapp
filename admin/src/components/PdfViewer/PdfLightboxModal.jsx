import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import PdfCanvasViewer from "./PdfCanvasViewer.jsx";
import "./PdfCanvasViewer.css";

/**
 * Full-screen native PDF lightbox viewer rendered directly into document.body
 * so users see only the crisp PDF document with minimal zoom/close controls.
 */
function PdfLightboxModal({ isOpen, title, fileName, url, onClose }) {
  const [zoom, setZoom] = useState(1);
  const [pageCount, setPageCount] = useState(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    setZoom(1);
    setPageCount(null);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !url) {
    return null;
  }

  const pageLabel = pageCount ? ` • ${pageCount} page${pageCount === 1 ? "" : "s"}` : "";

  return createPortal(
    <div
      className="pdf-lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title || "PDF Viewer"}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="pdf-lightbox-dialog" onClick={(event) => event.stopPropagation()}>
        <div className="pdf-lightbox-header">
          <div className="pdf-lightbox-title">
            <strong>{title || "PDF Document"}</strong>
            <span title={fileName}>
              {fileName || "Document"}
              {pageLabel}
            </span>
          </div>

          <div className="pdf-lightbox-controls">
            <button
              type="button"
              className="pdf-lightbox-btn"
              aria-label="Zoom out"
              disabled={zoom <= 0.6}
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
            >
              −
            </button>
            <span className="pdf-lightbox-zoom-label">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="pdf-lightbox-btn"
              aria-label="Zoom in"
              disabled={zoom >= 2.2}
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
            >
              +
            </button>
            <button
              type="button"
              className="pdf-lightbox-close"
              aria-label="Close PDF viewer"
              onClick={onClose}
            >
              ×
            </button>
          </div>
        </div>

        <div className="pdf-lightbox-body">
          <PdfCanvasViewer
            url={url}
            scaleMultiplier={zoom}
            onDocumentInfo={({ numPages }) => setPageCount(numPages)}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}

export default PdfLightboxModal;
