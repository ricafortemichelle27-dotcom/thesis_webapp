import { useState } from "react";
import { useNavigate } from "react-router-dom";
import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";
import { firstAvailable } from "./utils/eventMediaHelpers.js";
import { useEventDetailsData } from "./hooks/useEventDetailsData.js";
import { usePhotobooth } from "./hooks/usePhotobooth.js";
import EventProgramAndSpeakers from "./components/EventProgramAndSpeakers.jsx";
import EventHighlightsGallery from "./components/EventHighlightsGallery.jsx";
import EventSideActionsPanel from "./components/EventSideActionsPanel.jsx";
import {
  ConfirmHomeModal,
  PhotoboothModal,
} from "./components/EventDetailsModals.jsx";
import "./EventDetails.css";

export default function EventDetails() {
  const navigate = useNavigate();
  const [panelOpen, setPanelOpen] = useState(false);
  const [confirmHome, setConfirmHome] = useState(false);

  const {
    eventId,
    event,
    title,
    poster,
    speakers,
    program,
    gallery,
    lateAttendanceOpen,
    attendanceOutOpen,
    attendancePhase,
  } = useEventDetailsData();

  const statusPillMeta =
    attendancePhase === "in"
      ? { className: "phase-in", label: "Attendance IN Active" }
      : attendancePhase === "late-in"
        ? { className: "phase-late", label: "Late IN Active" }
        : attendancePhase === "out"
          ? { className: "phase-out", label: "Attendance OUT Active" }
          : attendancePhase === "mid-event"
            ? { className: "phase-mid", label: "Scanner Active • Event Showcase" }
            : { className: "phase-idle", label: "Event Showcase" };

  const {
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
    openCamera,
    closeCamera,
    clearPreview,
    takePhoto,
    takeBoomerang,
  } = usePhotobooth({
    onOpen: () => setPanelOpen(false),
  });

  const handleSideAttendance = (mode) => {
    if (!event || !eventId) return;
    if (mode === "late-in" && !lateAttendanceOpen) return;
    if (mode === "out" && !attendanceOutOpen) return;
    navigate(`/events/${eventId}/scan`, {
      state: { event, attendanceMode: mode, source: "event-details" },
    });
  };

  return (
    <div className="event-details-app">
      <div
        className="event-details-background"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />
      <div className="event-details-background-overlay" />

      <div className="event-details-page">
        <main className="event-details-content">
          <header className="event-details-top">
            <button
              type="button"
              className="event-details-back-button"
              aria-label="Back to events"
              onClick={() => navigate("/events")}
            >
              <i className="fa-solid fa-arrow-left" />
            </button>

            <div className="event-details-header-center">
              <div className="event-details-school-brand">
                <img
                  src={wisLogo}
                  alt="Westmead International School"
                  className="event-details-school-logo"
                />
                <div className="event-details-school-text">
                  <span className="event-details-westmead">WESTMEAD</span>
                  <span className="event-details-international">INTERNATIONAL SCHOOL</span>
                </div>
              </div>

              {event && (
                <div className={`event-details-live-pill ${statusPillMeta.className}`} role="status">
                  <span className="event-details-live-dot" aria-hidden="true" />
                  <span>{statusPillMeta.label}</span>
                </div>
              )}
            </div>
          </header>

          {!event ? (
            <section className="event-details-card event-details-empty">
              <i className="fa-regular fa-calendar-xmark" />
              <h1>Event information unavailable</h1>
              <p>Please select an event from the Events page.</p>
              <button
                type="button"
                className="event-details-primary-button"
                onClick={() => navigate("/events")}
              >
                Browse Events
              </button>
            </section>
          ) : (
            <article className="event-details-card">
              <section
                className="event-details-hero"
                style={
                  poster
                    ? {
                      backgroundImage: `linear-gradient(180deg, rgba(35,20,20,.05), rgba(43,11,15,.88)), url("${poster.replace(/"/g, "%22")}")`,
                    }
                    : {}
                }
              >
                <span className="event-details-hero-label">EVENT HIGHLIGHTS & INFORMATION</span>
                <div>
                  <h1>{title}</h1>
                  <p>
                    {[
                      event.date,
                      firstAvailable(
                        event.time,
                        event.startTime && event.endTime ? `${event.startTime} – ${event.endTime}` : ""
                      ),
                      event.venue,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                </div>
              </section>

              <EventProgramAndSpeakers
                event={event}
                speakers={speakers}
                program={program}
              />

              <EventHighlightsGallery eventId={eventId} gallery={gallery} />
            </article>
          )}
        </main>

        <EventSideActionsPanel
          panelOpen={panelOpen}
          onTogglePanel={() => setPanelOpen((x) => !x)}
          onOpenCamera={openCamera}
          lateAttendanceOpen={lateAttendanceOpen}
          attendanceOutOpen={attendanceOutOpen}
          onSideAttendance={handleSideAttendance}
          onRequestHome={() => {
            setPanelOpen(false);
            setConfirmHome(true);
          }}
        />

        <PhotoboothModal
          cameraOpen={cameraOpen}
          cameraError={cameraError}
          setCameraError={setCameraError}
          cameraReady={cameraReady}
          preview={preview}
          countdown={countdown}
          busy={busy}
          boomerangProgress={boomerangProgress}
          videoFailed={videoFailed}
          setVideoFailed={setVideoFailed}
          cameraVideoRef={cameraVideoRef}
          previewCanvasRef={previewCanvasRef}
          closeCamera={closeCamera}
          clearPreview={clearPreview}
          takePhoto={takePhoto}
          takeBoomerang={takeBoomerang}
        />

        <ConfirmHomeModal
          isOpen={confirmHome}
          onStay={() => setConfirmHome(false)}
          onConfirm={() => {
            closeCamera();
            navigate("/");
          }}
        />
      </div>
    </div>
  );
}
