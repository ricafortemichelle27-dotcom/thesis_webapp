import { useMemo, useRef, useState } from "react";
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

const SLIDE_LABELS = ["Overview", "Speakers & Schedule", "Pictures"];
const SWIPE_THRESHOLD_PX = 50;

function getScanCalloutMeta(attendancePhase) {
  if (attendancePhase === "in") {
    return {
      className: "phase-in",
      title: "Scan Your Finger for Attendance",
      subtitle: "Place your finger on the scanner — Time IN is recorded automatically.",
    };
  }
  if (attendancePhase === "late-in") {
    return {
      className: "phase-late",
      title: "Scan Your Finger for Late Attendance",
      subtitle: "Place your finger on the scanner — Late Time IN is recorded automatically.",
    };
  }
  if (attendancePhase === "out") {
    return {
      className: "phase-out",
      title: "Scan Your Finger for Time OUT",
      subtitle: "Place your finger on the scanner — Time OUT is recorded automatically.",
    };
  }
  if (attendancePhase === "mid-event") {
    return {
      className: "phase-mid",
      title: "Fingerprint Attendance Active",
      subtitle: "Scan your finger to check status. Time OUT opens 30 mins before the event ends.",
    };
  }
  return {
    className: "phase-idle",
    title: "Automatic Fingerprint Attendance",
    subtitle: "Place your finger on the scanner during attendance hours — no buttons needed.",
  };
}

export default function EventDetails() {
  const navigate = useNavigate();
  const [panelOpen, setPanelOpen] = useState(false);
  const [confirmHome, setConfirmHome] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const gestureRef = useRef({ active: false, startX: 0, startY: 0, axis: null });

  const {
    eventId,
    event,
    title,
    poster,
    speakers,
    program,
    gallery,
    attendancePhase,
  } = useEventDetailsData();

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

  const eventPictures = useMemo(() => {
    const items = [];
    const seen = new Set();
    const pushItem = (src, label) => {
      if (!src || seen.has(src)) return;
      seen.add(src);
      items.push({ src, type: "image", label: label || title });
    };

    for (const item of gallery) {
      if (item?.type === "image" && item?.src) {
        pushItem(item.src, item.label);
      }
    }
    pushItem(poster, title);
    pushItem(event?.logoUrl, `${title} Logo`);
    return items;
  }, [gallery, poster, event?.logoUrl, title]);

  const scanCallout = getScanCalloutMeta(attendancePhase);
  const timeRange = firstAvailable(
    event?.time,
    event?.startTime && event?.endTime ? `${event.startTime} – ${event.endTime}` : event?.startTime
  );
  const descriptionText = firstAvailable(event?.description, event?.about, event?.overview);

  const goToSlide = (nextIndex) => {
    const clamped = Math.max(0, Math.min(SLIDE_LABELS.length - 1, nextIndex));
    setActiveSlide(clamped);
    setDragOffset(0);
    setIsDragging(false);
  };

  const handleNextOrLoop = () => {
    goToSlide((activeSlide + 1) % SLIDE_LABELS.length);
  };

  const handleSwipeStart = (clientX, clientY, target) => {
    if (target?.closest?.("button, a, input, video")) {
      return;
    }
    gestureRef.current = {
      active: true,
      startX: clientX,
      startY: clientY,
      axis: null,
    };
  };

  const handleSwipeMove = (clientX, clientY) => {
    const state = gestureRef.current;
    if (!state.active) return;
    const dx = clientX - state.startX;
    const dy = clientY - state.startY;

    if (!state.axis) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        state.axis = "x";
        setIsDragging(true);
      } else {
        state.axis = "y";
        state.active = false;
        return;
      }
    }

    if (state.axis === "x") {
      const atStartEdge = activeSlide === 0 && dx > 0;
      const atEndEdge = activeSlide === SLIDE_LABELS.length - 1 && dx < 0;
      setDragOffset(atStartEdge || atEndEdge ? dx * 0.25 : dx);
    }
  };

  const handleSwipeEnd = () => {
    const state = gestureRef.current;
    gestureRef.current = { active: false, startX: 0, startY: 0, axis: null };
    if (state.axis !== "x") {
      setIsDragging(false);
      setDragOffset(0);
      return;
    }

    if (dragOffset <= -SWIPE_THRESHOLD_PX && activeSlide < SLIDE_LABELS.length - 1) {
      goToSlide(activeSlide + 1);
    } else if (dragOffset >= SWIPE_THRESHOLD_PX && activeSlide > 0) {
      goToSlide(activeSlide - 1);
    } else {
      setIsDragging(false);
      setDragOffset(0);
    }
  };

  const isLastSlide = activeSlide === SLIDE_LABELS.length - 1;

  return (
    <div className="event-details-app">
      <div
        className="event-details-background"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />
      <div className="event-details-background-overlay" />

      <div className="event-details-page">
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
          </div>
        </header>

        {!event ? (
          <main className="event-details-content">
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
          </main>
        ) : (
          <>
            <div
              className="event-details-carousel-viewport"
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (t) handleSwipeStart(t.clientX, t.clientY, e.target);
              }}
              onTouchMove={(e) => {
                const t = e.touches[0];
                if (t) handleSwipeMove(t.clientX, t.clientY);
              }}
              onTouchEnd={handleSwipeEnd}
              onTouchCancel={handleSwipeEnd}
              onPointerDown={(e) => {
                if (e.pointerType === "touch") return;
                handleSwipeStart(e.clientX, e.clientY, e.target);
              }}
              onPointerMove={(e) => {
                if (e.pointerType === "touch") return;
                handleSwipeMove(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (e.pointerType === "touch") return;
                handleSwipeEnd();
              }}
              onPointerCancel={(e) => {
                if (e.pointerType === "touch") return;
                handleSwipeEnd();
              }}
            >
              <div
                className={`event-details-carousel-track ${isDragging ? "is-dragging" : ""}`}
                style={{
                  transform: `translate3d(calc(${-activeSlide * 100}% + ${dragOffset}px), 0, 0)`,
                }}
              >
                {/* SLIDE 0: INTRODUCTORY EVENT OVERVIEW */}
                <section
                  className="event-details-slide-page"
                  aria-label="Event Overview"
                  aria-hidden={activeSlide !== 0}
                >
                  <article className="event-details-card">
                    <section
                      className="event-details-hero"
                      style={
                        poster
                          ? {
                              backgroundImage: `linear-gradient(180deg, rgba(35,20,20,.08), rgba(43,11,15,.88)), url("${poster.replace(/"/g, "%22")}")`,
                            }
                          : {}
                      }
                    >
                      <span className="event-details-hero-label">EVENT OVERVIEW</span>
                      <div>
                        <h1>{title}</h1>
                        <p>
                          {[event.date, timeRange, event.venue].filter(Boolean).join(" • ")}
                        </p>
                      </div>
                    </section>

                    <div className="event-details-info-chips">
                      {event.date && (
                        <div className="event-details-info-chip">
                          <i className="fa-regular fa-calendar" />
                          <div>
                            <small>Date</small>
                            <strong>{event.date}</strong>
                          </div>
                        </div>
                      )}
                      {timeRange && (
                        <div className="event-details-info-chip">
                          <i className="fa-regular fa-clock" />
                          <div>
                            <small>Time</small>
                            <strong>{timeRange}</strong>
                          </div>
                        </div>
                      )}
                      {event.venue && (
                        <div className="event-details-info-chip is-wide">
                          <i className="fa-solid fa-location-dot" />
                          <div>
                            <small>Venue</small>
                            <strong>{event.venue}</strong>
                          </div>
                        </div>
                      )}
                      {event.eligibility && (
                        <div className="event-details-info-chip is-wide">
                          <i className="fa-solid fa-users" />
                          <div>
                            <small>Participants</small>
                            <strong>{event.eligibility}</strong>
                          </div>
                        </div>
                      )}
                    </div>

                    <section className="event-details-block">
                      <h2><i className="fa-solid fa-circle-info" /> About the Event</h2>
                      <p>{descriptionText || "Welcome to this event!"}</p>
                    </section>

                    {eventPictures.length > 0 && (
                      <section className="event-details-block">
                        <div className="event-details-gallery-heading">
                          <h2><i className="fa-solid fa-images" /> Pictures</h2>
                          <button
                            type="button"
                            className="event-details-see-all-link"
                            onClick={() => goToSlide(2)}
                          >
                            See all <i className="fa-solid fa-chevron-right" />
                          </button>
                        </div>

                        <div className="event-details-intro-pictures">
                          {eventPictures.slice(0, 4).map((pic, index) => (
                            <button
                              type="button"
                              key={`${pic.src}-${index}`}
                              className="event-details-intro-pic"
                              aria-label={`Open picture ${index + 1}`}
                              onClick={() => goToSlide(2)}
                            >
                              <img src={pic.src} alt={pic.label || title} />
                            </button>
                          ))}
                        </div>
                      </section>
                    )}

                    <div
                      className={`event-details-scan-callout ${scanCallout.className}`}
                      role="status"
                    >
                      <div className="event-details-scan-icon" aria-hidden="true">
                        <i className="fa-solid fa-fingerprint" />
                      </div>
                      <div className="event-details-scan-copy">
                        <strong>{scanCallout.title}</strong>
                        <span>{scanCallout.subtitle}</span>
                      </div>
                    </div>
                  </article>
                </section>

                {/* SLIDE 1: SPEAKERS & SCHEDULE */}
                <section
                  className="event-details-slide-page"
                  aria-label="Speakers and Schedule"
                  aria-hidden={activeSlide !== 1}
                >
                  <article className="event-details-card">
                    <div className="event-details-slide-header">
                      <span className="event-details-slide-kicker">PAGE 2 OF 3</span>
                      <h1>Speakers & Schedule</h1>
                    </div>
                    <EventProgramAndSpeakers
                      event={event}
                      speakers={speakers}
                      program={program}
                    />
                  </article>
                </section>

                {/* SLIDE 2: EVENT PICTURES */}
                <section
                  className="event-details-slide-page"
                  aria-label="Event Pictures"
                  aria-hidden={activeSlide !== 2}
                >
                  <article className="event-details-card">
                    <div className="event-details-slide-header">
                      <span className="event-details-slide-kicker">PAGE 3 OF 3</span>
                      <h1>Event Highlights</h1>
                    </div>
                    <EventHighlightsGallery
                      eventId={eventId}
                      gallery={gallery}
                      fallbackMedia={eventPictures}
                    />
                  </article>
                </section>
              </div>
            </div>

            <nav className="event-details-pager-bar" aria-label="Event showcase pages">
              <button
                type="button"
                className="event-details-pager-prev"
                aria-label="Previous page"
                disabled={activeSlide === 0}
                onClick={() => goToSlide(activeSlide - 1)}
              >
                <i className="fa-solid fa-chevron-left" />
              </button>

              <div className="event-details-pager-center">
                <div className="event-details-pager-dots">
                  {SLIDE_LABELS.map((label, index) => (
                    <button
                      key={label}
                      type="button"
                      className={`event-details-pager-dot ${index === activeSlide ? "is-active" : ""}`}
                      aria-label={`Go to ${label}`}
                      aria-current={index === activeSlide ? "page" : undefined}
                      onClick={() => goToSlide(index)}
                    />
                  ))}
                </div>
                <span className="event-details-pager-label">
                  {SLIDE_LABELS[activeSlide]}
                </span>
              </div>

              <button
                type="button"
                className="event-details-pager-next"
                aria-label={isLastSlide ? "Back to overview" : "Next page"}
                onClick={handleNextOrLoop}
              >
                <span>{isLastSlide ? "Overview" : "Next"}</span>
                <i
                  className={`fa-solid fa-${isLastSlide ? "rotate-left" : "arrow-right"}`}
                  aria-hidden="true"
                />
              </button>
            </nav>
          </>
        )}

        <EventSideActionsPanel
          panelOpen={panelOpen}
          onTogglePanel={() => setPanelOpen((x) => !x)}
          onOpenCamera={openCamera}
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
