import { useEffect, useState } from "react";

const SLIDESHOW_INTERVAL_MS = 4500;

/**
 * Renders the welcoming stage for an event: an auto-playing video, a crossfading
 * photo slideshow, or the cover photo fallback, with overlaid event details.
 */
export default function EventWelcomeStage({
  title,
  subtitle,
  poster,
  welcomeMediaType,
  welcomeVideoUrl,
  welcomeSlideshowPhotos,
}) {
  const photos = Array.isArray(welcomeSlideshowPhotos) ? welcomeSlideshowPhotos : [];
  const isVideoMode = welcomeMediaType === "video" && Boolean(welcomeVideoUrl);
  const isSlideshowMode = welcomeMediaType === "slideshow" && photos.length > 0;
  const hasMedia = isVideoMode || isSlideshowMode || Boolean(poster);

  const [isMuted, setIsMuted] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);

  const photosKey = photos.join("|");

  useEffect(() => {
    setSlideIndex(0);
  }, [photosKey]);

  useEffect(() => {
    if (!isSlideshowMode || photos.length <= 1) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % photos.length);
    }, SLIDESHOW_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isSlideshowMode, photos.length]);

  const safeSlideIndex = photos.length > 0 ? slideIndex % photos.length : 0;

  return (
    <section
      className={`event-details-hero event-welcome-stage ${hasMedia ? "has-media" : ""} ${isVideoMode ? "is-video-mode" : ""} ${isSlideshowMode ? "is-slideshow-mode" : ""}`.trim()}
      style={
        !isVideoMode && !isSlideshowMode && poster
          ? {
              backgroundImage: `url("${poster.replace(/"/g, "%22")}")`,
            }
          : undefined
      }
    >
      {isVideoMode && (
        <video
          key={welcomeVideoUrl}
          className="event-welcome-video"
          src={welcomeVideoUrl}
          autoPlay
          loop
          muted={isMuted}
          playsInline
        />
      )}

      {isSlideshowMode && (
        <div className="event-welcome-slideshow" aria-live="off">
          {photos.map((photoUrl, index) => (
            <img
              key={`${photoUrl}-${index}`}
              src={photoUrl}
              alt={`${title} welcome slide ${index + 1}`}
              className={`event-welcome-slide-img ${index === safeSlideIndex ? "is-active" : ""}`}
            />
          ))}
        </div>
      )}

      <div className="event-welcome-scrim" aria-hidden="true" />

      <div className="event-welcome-overlay-content">
        <div className="event-welcome-top-row">
          <span className="event-details-hero-label">EVENT OVERVIEW</span>

          {isVideoMode && (
            <button
              type="button"
              className="event-welcome-mute-btn"
              aria-label={isMuted ? "Unmute welcome video" : "Mute welcome video"}
              onClick={() => setIsMuted((prev) => !prev)}
            >
              <i className={`fa-solid fa-${isMuted ? "volume-xmark" : "volume-high"}`} />
            </button>
          )}

          {isSlideshowMode && photos.length > 1 && (
            <div className="event-welcome-slide-dots" aria-label="Slideshow controls">
              {photos.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  className={`event-welcome-slide-dot ${index === safeSlideIndex ? "is-active" : ""}`}
                  aria-label={`Show slide ${index + 1}`}
                  aria-current={index === safeSlideIndex ? "true" : undefined}
                  onClick={() => setSlideIndex(index)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="event-welcome-title-block">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
    </section>
  );
}
