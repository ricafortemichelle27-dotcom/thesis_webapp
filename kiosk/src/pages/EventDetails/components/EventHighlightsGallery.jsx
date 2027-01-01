import { useEffect, useRef, useState } from "react";

const SLIDE_DURATION_MS = 4000;

function HighlightVideoLayer({ src, isLayerActive, shouldPlay, loop, onEnded }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isLayerActive && shouldPlay) {
      video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isLayerActive, shouldPlay]);

  return (
    <video
      ref={videoRef}
      className="event-highlights-main-media"
      src={src}
      autoPlay={isLayerActive && shouldPlay}
      muted
      playsInline
      loop={loop}
      onEnded={onEnded}
    />
  );
}

/**
 * Slideshow gallery displaying consented event highlight photos and videos
 * with smooth crossfade transitions, ambient backdrop, and segmented progress.
 */
function EventHighlightsGallery({ eventId, gallery, isActive = true }) {
  const mediaItems = Array.isArray(gallery) ? gallery : [];
  const [slideState, setSlideState] = useState(() => ({
    eventId,
    index: 0,
    playing: true,
  }));

  const rawIndex = slideState.eventId === eventId ? slideState.index : 0;
  const activeIndex = mediaItems.length ? rawIndex % mediaItems.length : 0;
  const playing = slideState.eventId === eventId ? slideState.playing : true;
  const current = mediaItems.length ? mediaItems[activeIndex] : null;
  const isImageAutoAdvancing =
    playing && isActive && mediaItems.length >= 2 && current?.type !== "video";

  useEffect(() => {
    if (!isImageAutoAdvancing) return undefined;
    const id = window.setTimeout(() => {
      setSlideState((prev) => ({
        eventId,
        index: ((prev.eventId === eventId ? prev.index : 0) + 1) % mediaItems.length,
        playing: prev.eventId === eventId ? prev.playing : true,
      }));
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [isImageAutoAdvancing, mediaItems.length, activeIndex, eventId]);

  const goToSlide = (step) => {
    if (!mediaItems.length) return;
    setSlideState({
      eventId,
      index: (activeIndex + step + mediaItems.length) % mediaItems.length,
      playing,
    });
  };

  const selectSlide = (index) => {
    if (!mediaItems.length) return;
    setSlideState({
      eventId,
      index,
      playing,
    });
  };

  const togglePlaying = () => {
    setSlideState({
      eventId,
      index: activeIndex,
      playing: !playing,
    });
  };

  return (
    <section className="event-details-block event-details-gallery-block">
      <div className="event-details-gallery-heading">
        <h2><i className="fa-solid fa-images" /> Highlights</h2>
        {mediaItems.length > 0 && (
          <span>
            {mediaItems.length} {mediaItems.length === 1 ? "item" : "items"}
          </span>
        )}
      </div>

      {mediaItems.length > 0 && (
        <div className="event-details-slide" aria-live="off">
          {mediaItems.length > 1 && (
            <div className="event-highlights-progress-bar" aria-hidden="true">
              {mediaItems.map((item, idx) => {
                const isDone = idx < activeIndex;
                const isCurrent = idx === activeIndex;
                return (
                  <div
                    key={`${item.id || item.src}-${idx}`}
                    className={`event-highlights-progress-seg ${isDone ? "is-done" : ""} ${isCurrent ? "is-active" : ""}`}
                  >
                    {isCurrent && (
                      <span
                        key={`${eventId}-${activeIndex}-${item.src}`}
                        className="event-highlights-progress-fill"
                        style={{
                          animationDuration: `${SLIDE_DURATION_MS}ms`,
                          animationPlayState: isImageAutoAdvancing ? "running" : "paused",
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div
            className={`event-highlights-status-pill ${playing ? "is-playing" : "is-paused"}`}
          >
            <span className="event-highlights-status-dot" aria-hidden="true" />
            <span>{playing ? "Slideshow" : "Paused"}</span>
          </div>

          {mediaItems.map((item, index) => {
            const isLayerActive = index === activeIndex;
            return (
              <div
                key={`${item.id || item.src}-${index}`}
                className={`event-highlights-layer ${isLayerActive ? "is-active" : ""}`}
                aria-hidden={!isLayerActive}
              >
                {item.type === "video" ? (
                  <HighlightVideoLayer
                    src={item.src}
                    isLayerActive={isLayerActive}
                    shouldPlay={isActive && playing}
                    loop={mediaItems.length === 1}
                    onEnded={() => {
                      if (mediaItems.length > 1 && playing) {
                        setSlideState({
                          eventId,
                          index: (activeIndex + 1) % mediaItems.length,
                          playing: true,
                        });
                      }
                    }}
                  />
                ) : (
                  <>
                    <img
                      className="event-highlights-ambient-bg"
                      src={item.src}
                      alt=""
                      aria-hidden="true"
                    />
                    <img
                      className="event-highlights-main-media"
                      src={item.src}
                      alt={item.label || `Event highlight ${index + 1}`}
                    />
                  </>
                )}
                {item.label && (
                  <div className="event-details-slide-caption">{item.label}</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="event-details-gallery-controls">
        <button
          type="button"
          aria-label="Previous highlight"
          disabled={mediaItems.length < 2}
          onClick={() => goToSlide(-1)}
        >
          <i className="fa-solid fa-chevron-left" />
        </button>

        <button
          type="button"
          aria-label={playing ? "Pause slideshow" : "Play slideshow"}
          disabled={mediaItems.length < 2}
          onClick={togglePlaying}
        >
          <i className={`fa-solid fa-${playing ? "pause" : "play"}`} />
        </button>

        <span>{mediaItems.length ? `${activeIndex + 1} / ${mediaItems.length}` : "0 / 0"}</span>

        <button
          type="button"
          aria-label="Next highlight"
          disabled={mediaItems.length < 2}
          onClick={() => goToSlide(1)}
        >
          <i className="fa-solid fa-chevron-right" />
        </button>
      </div>

      {mediaItems.length > 1 && (
        <div className="event-details-thumbnails">
          {mediaItems.map((item, index) => (
            <button
              type="button"
              key={`${item.id || item.src}-${index}`}
              className={index === activeIndex ? "selected" : ""}
              onClick={() => selectSlide(index)}
              aria-label={`View highlight ${index + 1}`}
            >
              {item.type === "video" ? (
                <span><i className="fa-solid fa-film" /></span>
              ) : (
                <img src={item.src} alt="" />
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export default EventHighlightsGallery;
