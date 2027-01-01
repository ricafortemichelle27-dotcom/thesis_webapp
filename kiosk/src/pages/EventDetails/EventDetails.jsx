import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";
import { firstAvailable } from "./utils/eventMediaHelpers.js";
import {
  addConsentedHighlight,
  getConsentedHighlights,
} from "./utils/highlightMediaStore.js";
import { useEventDetailsData } from "./hooks/useEventDetailsData.js";
import { usePhotobooth } from "./hooks/usePhotobooth.js";
import EventProgramAndSpeakers from "./components/EventProgramAndSpeakers.jsx";
import EventHighlightsGallery from "./components/EventHighlightsGallery.jsx";
import EventSideActionsPanel from "./components/EventSideActionsPanel.jsx";
import EventWelcomeStage from "./components/EventWelcomeStage.jsx";
import { PhotoboothModal } from "./components/EventDetailsModals.jsx";
import "./EventDetails.css";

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
  const [isHighlightsVisible, setIsHighlightsVisible] = useState(false);

  const scrollerRef = useRef(null);
  const speakersSectionRef = useRef(null);
  const highlightsSectionRef = useRef(null);

  const {
    eventId,
    event,
    title,
    poster,
    speakers,
    program,
    gallery,
    attendancePhase,
    photoboothOpen,
  } = useEventDetailsData();

  const [consentedHighlights, setConsentedHighlights] = useState(() =>
    getConsentedHighlights(eventId)
  );

  useEffect(() => {
    setConsentedHighlights(getConsentedHighlights(eventId));
  }, [eventId]);

  const highlightMedia = useMemo(
    () => [...gallery, ...consentedHighlights],
    [gallery, consentedHighlights]
  );

  const hasSpeakers = speakers.length > 0 || program.length > 0;
  const hasHighlights = highlightMedia.length > 0;

  useEffect(() => {
    const root = scrollerRef.current;
    const target = highlightsSectionRef.current;
    if (!hasHighlights || !root || !target || typeof IntersectionObserver === "undefined") {
      setIsHighlightsVisible(false);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setIsHighlightsVisible(Boolean(entries[0]?.isIntersecting));
      },
      { root, threshold: 0.35 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasHighlights, eventId]);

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
    capturePreviewMedia,
    takePhoto,
    takeBoomerang,
  } = usePhotobooth({
    onOpen: () => setPanelOpen(false),
  });

  useEffect(() => {
    if (cameraOpen && !photoboothOpen && !preview && !busy) {
      closeCamera();
    }
  }, [cameraOpen, photoboothOpen, preview, busy, closeCamera]);

  const handleOpenCamera = () => {
    if (!photoboothOpen) return;
    openCamera();
  };

  const scrollToTop = () => {
    scrollerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToSection = (ref) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSaveToHighlights = async () => {
    try {
      const captured = await capturePreviewMedia();
      if (!captured?.src) {
        setCameraError("Unable to save this capture. Please retake.");
        return;
      }
      const next = addConsentedHighlight(eventId, {
        ...captured,
        label: title || "Event Highlight",
      });
      setConsentedHighlights(next);
      closeCamera();
      requestAnimationFrame(() => {
        highlightsSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    } catch (error) {
      setCameraError(error?.message || "Unable to add this capture to highlights.");
    }
  };

  const scanCallout = getScanCalloutMeta(attendancePhase);
  const timeRange = firstAvailable(
    event?.time,
    event?.startTime && event?.endTime ? `${event.startTime} – ${event.endTime}` : event?.startTime
  );
  const descriptionText = firstAvailable(event?.description, event?.about, event?.overview);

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
            aria-label="Back to home"
            onClick={() => {
              closeCamera();
              navigate("/");
            }}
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
              <p>Please select an event from the Home page.</p>
              <button
                type="button"
                className="event-details-primary-button"
                onClick={() => navigate("/")}
              >
                Back to Home
              </button>
            </section>
          </main>
        ) : (
          <main ref={scrollerRef} className="event-details-vertical-scroller">
            {/* SECTION 1: EVENT OVERVIEW */}
            <section
              className="event-details-page-section"
              aria-label="Event Overview"
            >
              <article className="event-details-card event-details-section-card">
                <EventWelcomeStage
                  title={title}
                  subtitle={[event.date, timeRange, event.venue]
                    .filter(Boolean)
                    .join(" • ")}
                  poster={poster}
                  welcomeMediaType={event.welcomeMediaType}
                  welcomeVideoUrl={event.welcomeVideoUrl}
                  welcomeSlideshowPhotos={event.welcomeSlideshowPhotos}
                />

                <section className="event-details-block">
                  <h2><i className="fa-solid fa-circle-info" /> About the Event</h2>
                  <p>{descriptionText || "Welcome to this event!"}</p>
                  {event.eligibility && (
                    <p className="event-details-eligibility-note">
                      <i className="fa-solid fa-users" aria-hidden="true" />
                      <span>{event.eligibility}</span>
                    </p>
                  )}
                </section>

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

                {(hasSpeakers || hasHighlights) && (
                  <div className="event-details-scroll-cue-wrap">
                    <button
                      type="button"
                      className="event-details-scroll-cue"
                      onClick={() =>
                        scrollToSection(
                          hasSpeakers ? speakersSectionRef : highlightsSectionRef
                        )
                      }
                    >
                      <span>{hasSpeakers ? "Guest Speakers" : "Event Highlights"}</span>
                      <i className="fa-solid fa-chevron-down" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </article>
            </section>

            {/* SECTION 2: GUEST SPEAKERS (FULL PAGE-WITHIN-A-PAGE WHEN PRESENT) */}
            {hasSpeakers && (
              <section
                ref={speakersSectionRef}
                className="event-details-page-section is-subpage"
                aria-label="Guest Speakers"
              >
                <article className="event-details-card event-details-section-card event-details-subpage-card">
                  <div className="event-details-slide-header event-details-subpage-header">
                    <div>
                      <span className="event-details-slide-kicker">GUEST SPEAKERS</span>
                      <h1>Guest Speakers</h1>
                    </div>
                    <button
                      type="button"
                      className="event-details-top-jump"
                      onClick={scrollToTop}
                    >
                      <i className="fa-solid fa-arrow-up" aria-hidden="true" />
                      <span>Overview</span>
                    </button>
                  </div>

                  <EventProgramAndSpeakers
                    event={event}
                    speakers={speakers}
                    program={program}
                  />

                  {hasHighlights && (
                    <div className="event-details-scroll-cue-wrap">
                      <button
                        type="button"
                        className="event-details-scroll-cue"
                        onClick={() => scrollToSection(highlightsSectionRef)}
                      >
                        <span>Event Highlights</span>
                        <i className="fa-solid fa-chevron-down" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </article>
              </section>
            )}

            {/* SECTION 3: EVENT HIGHLIGHTS (FULL PAGE-WITHIN-A-PAGE WHEN PRESENT) */}
            {hasHighlights && (
              <section
                ref={highlightsSectionRef}
                className="event-details-page-section is-subpage"
                aria-label="Event Highlights"
              >
                <article className="event-details-card event-details-section-card event-details-subpage-card">
                  <div className="event-details-slide-header event-details-subpage-header">
                    <div>
                      <span className="event-details-slide-kicker">EVENT HIGHLIGHTS</span>
                      <h1>Event Highlights</h1>
                    </div>
                    <button
                      type="button"
                      className="event-details-top-jump"
                      onClick={scrollToTop}
                    >
                      <i className="fa-solid fa-arrow-up" aria-hidden="true" />
                      <span>Overview</span>
                    </button>
                  </div>

                  <EventHighlightsGallery
                    eventId={eventId}
                    gallery={highlightMedia}
                    isActive={isHighlightsVisible}
                  />
                </article>
              </section>
            )}
          </main>
        )}

        <EventSideActionsPanel
          panelOpen={panelOpen}
          onTogglePanel={() => setPanelOpen((x) => !x)}
          photoboothOpen={photoboothOpen}
          onOpenCamera={handleOpenCamera}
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
          onSaveToHighlights={handleSaveToHighlights}
          takePhoto={takePhoto}
          takeBoomerang={takeBoomerang}
        />
      </div>
    </div>
  );
}
