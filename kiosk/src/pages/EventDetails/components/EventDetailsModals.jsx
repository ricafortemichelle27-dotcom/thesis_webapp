/**
 * WIS Photobooth modal dialog supporting photo capture and Boomerang recording.
 */
export function PhotoboothModal({
  cameraOpen,
  cameraError,
  setCameraError,
  cameraReady,
  preview,
  countdown,
  busy,
  boomerangProgress,
  videoFailed,
  setVideoFailed,
  cameraVideoRef,
  previewCanvasRef,
  closeCamera,
  clearPreview,
  onSaveToHighlights,
  takePhoto,
  takeBoomerang,
}) {
  if (!cameraOpen) return null;

  return (
    <div className="event-details-modal-backdrop">
      <section
        className="event-details-modal wis-photobooth"
        role="dialog"
        aria-modal="true"
        aria-label="WIS Photobooth"
      >
        <div className="wis-booth-header">
          <div className="wis-booth-brand">
            <span className="wis-booth-logo">
              <i className="fa-solid fa-camera-retro" />
            </span>
            <div>
              <h2>WIS Photobooth</h2>
              <small>CAPTURE YOUR EVENT MOMENTS</small>
            </div>
          </div>
          <button
            className="wis-booth-close"
            type="button"
            aria-label="Close photobooth"
            onClick={closeCamera}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <div className="wis-booth-frame">
          <div className="wis-booth-screen">
            {!preview && (
              <video
                ref={cameraVideoRef}
                className="wis-booth-live"
                autoPlay
                muted
                playsInline
              />
            )}
            {preview?.type === "image" && (
              <img
                className="wis-booth-live"
                src={preview.url}
                alt="Captured photobooth photo"
              />
            )}
            {preview?.type === "video" && !videoFailed && (
              <video
                key={preview.url}
                className="wis-booth-live"
                src={preview.url}
                autoPlay
                loop
                muted
                playsInline
                controls
                onError={() => setVideoFailed(true)}
                onLoadedMetadata={(e) => {
                  if (!e.currentTarget.videoWidth) setVideoFailed(true);
                }}
              />
            )}
            {(preview?.type === "animation" ||
              (preview?.type === "video" && videoFailed)) && (
              <canvas
                ref={previewCanvasRef}
                className="wis-booth-live"
                aria-label="Animated Boomerang preview"
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            )}
            <span className="wis-booth-live-tag">
              <i className="fa-solid fa-circle" /> {preview ? "PREVIEW" : "LIVE CAMERA"}
            </span>
            {countdown !== null && (
              <div className="wis-booth-countdown">{countdown}</div>
            )}
            {busy && countdown === null && boomerangProgress > 0 && (
              <div className="wis-booth-progress">
                Creating Boomerang... {boomerangProgress}%
              </div>
            )}
          </div>
          <div className="wis-booth-frame-footer">Make every moment memorable</div>
        </div>

        {cameraError && (
          <p className="event-details-error" role="alert">{cameraError}</p>
        )}

        {preview ? (
          <div className="wis-booth-consent">
            <div className="wis-booth-consent-copy">
              <strong>Add this to Event Highlights?</strong>
              <small>
                With your permission, this moment will be displayed on the Event
                Highlights page.
              </small>
            </div>
            <div className="wis-booth-actions wis-booth-consent-actions">
              <button
                type="button"
                className="wis-booth-action primary"
                onClick={onSaveToHighlights}
              >
                <i className="fa-solid fa-check" /> Yes, Add to Highlights
              </button>
              <button
                type="button"
                className="wis-booth-action secondary"
                onClick={() => {
                  clearPreview();
                  setCameraError("");
                }}
              >
                <i className="fa-solid fa-rotate-right" /> Retake
              </button>
              <button
                type="button"
                className="wis-booth-action ghost"
                onClick={closeCamera}
              >
                No, Close
              </button>
            </div>
          </div>
        ) : (
          <div className="wis-booth-actions">
            <button
              type="button"
              className="wis-booth-action primary"
              disabled={!cameraReady || busy}
              onClick={takePhoto}
            >
              <i className="fa-solid fa-camera" /> Take Photo <small>3-second countdown</small>
            </button>
            <button
              type="button"
              className="wis-booth-action secondary"
              disabled={!cameraReady || busy}
              onClick={takeBoomerang}
            >
              <i className="fa-solid fa-rotate" /> Boomerang <small>Forward + reverse</small>
            </button>
          </div>
        )}

        <p className="wis-booth-privacy">
          <i className="fa-solid fa-camera-retro" /> Capture and preview your event moments right on the kiosk.
        </p>
      </section>
    </div>
  );
}

/**
 * Confirmation modal before leaving Event Details back to the Home screen.
 */
export function ConfirmHomeModal({ isOpen, onStay, onConfirm }) {
  if (!isOpen) return null;

  return (
    <div className="event-details-modal-backdrop">
      <section
        className="event-details-modal event-details-confirm"
        role="dialog"
        aria-modal="true"
        aria-label="Return home"
      >
        <h2>Return to Home?</h2>
        <p>You'll leave the event details page.</p>
        <div className="event-details-confirm-actions">
          <button type="button" onClick={onStay}>Stay Here</button>
          <button type="button" className="event-details-primary-button" onClick={onConfirm}>
            Go Home
          </button>
        </div>
      </section>
    </div>
  );
}
