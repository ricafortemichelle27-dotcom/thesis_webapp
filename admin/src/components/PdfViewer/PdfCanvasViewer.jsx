import { useEffect, useRef, useState } from "react";
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "./PdfCanvasViewer.css";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_CACHED_PDFS = 15;
const pdfBytesCache = new Map();
const inFlightPdfFetches = new Map();

function storePdfBytes(url, bytes) {
  if (pdfBytesCache.size >= MAX_CACHED_PDFS) {
    const oldestKey = pdfBytesCache.keys().next().value;
    if (oldestKey !== undefined) {
      pdfBytesCache.delete(oldestKey);
    }
  }
  pdfBytesCache.set(url, bytes);
}

async function fetchPdfBytes(url) {
  if (pdfBytesCache.has(url)) {
    return pdfBytesCache.get(url);
  }
  if (inFlightPdfFetches.has(url)) {
    return inFlightPdfFetches.get(url);
  }

  const promise = (async () => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Unable to load PDF (${response.status})`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length === 0) {
      throw new Error("PDF file is empty.");
    }
    storePdfBytes(url, bytes);
    return bytes;
  })().finally(() => {
    inFlightPdfFetches.delete(url);
  });

  inFlightPdfFetches.set(url, promise);
  return promise;
}

/**
 * Native canvas PDF renderer powered by pdfjs-dist.
 * Renders only crisp PDF document pages with zero browser iframe chrome/toolbars.
 */
function PdfCanvasViewer({ url, scaleMultiplier = 1, maxPages, onDocumentInfo }) {
  const containerRef = useRef(null);
  const pagesRef = useRef(null);
  const onDocumentInfoRef = useRef(onDocumentInfo);
  onDocumentInfoRef.current = onDocumentInfo;

  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!url) {
      setStatus("error");
      setErrorMessage("No PDF URL available.");
      return undefined;
    }

    let cancelled = false;
    let loadingTask = null;
    let pdfDoc = null;
    let activeRenderTask = null;

    const pagesEl = pagesRef.current;
    if (pagesEl) {
      pagesEl.innerHTML = "";
    }

    setStatus("loading");
    setErrorMessage("");

    (async () => {
      try {
        const cachedBytes = await fetchPdfBytes(url);
        if (cancelled) return;

        // Always pass a fresh copy because PDF.js transfers/detaches buffers to its Web Worker.
        loadingTask = getDocument({ data: cachedBytes.slice() });
        pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await pdfDoc.destroy();
          return;
        }

        onDocumentInfoRef.current?.({ numPages: pdfDoc.numPages });

        const targetContainer = containerRef.current;
        const targetPages = pagesRef.current;
        if (!targetContainer || !targetPages) return;

        const containerStyle = window.getComputedStyle(targetContainer);
        const horizontalPadding =
          (parseFloat(containerStyle.paddingLeft) || 0) +
          (parseFloat(containerStyle.paddingRight) || 0);
        const availableWidth = Math.max(220, targetContainer.clientWidth - horizontalPadding);
        const totalPagesToRender = maxPages
          ? Math.min(pdfDoc.numPages, maxPages)
          : pdfDoc.numPages;
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNumber = 1; pageNumber <= totalPagesToRender; pageNumber += 1) {
          if (cancelled) return;

          const page = await pdfDoc.getPage(pageNumber);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = (availableWidth / baseViewport.width) * scaleMultiplier;
          const viewport = page.getViewport({ scale: fitScale });

          const canvas = document.createElement("canvas");
          canvas.className = "pdf-canvas-page";
          canvas.width = Math.floor(viewport.width * outputScale);
          canvas.height = Math.floor(viewport.height * outputScale);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          targetPages.appendChild(canvas);

          const context = canvas.getContext("2d");
          const transform =
            outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;

          activeRenderTask = page.render({
            canvasContext: context,
            viewport,
            transform,
          });
          await activeRenderTask.promise;
          activeRenderTask = null;
        }

        if (!cancelled) {
          setStatus("ready");
        }
      } catch (err) {
        if (cancelled) return;
        const name = err?.name || "";
        if (name === "RenderingCancelledException") return;
        setStatus("error");
        setErrorMessage(err?.message || "Failed to display PDF.");
      }
    })();

    return () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // Ignore cancel race.
        }
      }
      if (loadingTask) {
        try {
          loadingTask.destroy();
        } catch {
          // Ignore destroy race.
        }
      }
      if (pdfDoc) {
        try {
          pdfDoc.destroy();
        } catch {
          // Ignore destroy race.
        }
      }
    };
  }, [url, scaleMultiplier, maxPages]);

  return (
    <div ref={containerRef} className="pdf-canvas-viewer">
      {status === "loading" && (
        <div className="pdf-canvas-status">Loading PDF…</div>
      )}
      {status === "error" && (
        <div className="pdf-canvas-status is-error">{errorMessage}</div>
      )}
      <div
        ref={pagesRef}
        className="pdf-canvas-pages"
        style={{ display: status === "ready" ? "flex" : "none" }}
      />
    </div>
  );
}

export default PdfCanvasViewer;
