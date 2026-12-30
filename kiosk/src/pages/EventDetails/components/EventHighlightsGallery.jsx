import { useEffect, useState } from "react";

/**
 * Slideshow gallery displaying event photos and highlight videos.
 */
function EventHighlightsGallery({ eventId, gallery, fallbackMedia = [] }) {
  const mediaItems = gallery.length > 0 ? gallery : fallbackMedia;
  const [slideState, setSlideState] = useState(() => ({
    eventId,
    index: 0,
    playing: true,
  }));

  const activeIndex = slideState.eventId === eventId ? slideState.index : 0;
  const rawPlaying = slideState.eventId === eventId ? slideState.playing : true;
  const current = mediaItems.length ? mediaItems[activeIndex % mediaItems.length] : null;
  const playing = rawPlaying && current?.type !== "video";

  useEffect(() => {
    if (!playing || mediaItems.length < 2 || !current) return;
    const id = setTimeout(() => {
      setSlideState((prev) => ({
        eventId,
        index: ((prev.eventId === eventId ? prev.index : 0) + 1) % mediaItems.length,
        playing: prev.eventId === eventId ? prev.playing : true,
      }));
    }, 4500);
    return () => clearTimeout(id);
  }, [playing, mediaItems.length, activeIndex, current, eventId]);

  const goToSlide = (step) => {
    if (mediaItems.length) {
      setSlideState({
        eventId,
        index: (activeIndex + step + mediaItems.length) % mediaItems.length,
        playing: false,
      });
    }
  };

  return (
    <section className="event-details-block event-details-gallery-block">
      <div className="event-details-gallery-heading">
        <h2><i className="fa-solid fa-images" /> Event Pictures</h2>
        {mediaItems.length > 0 && (
          <span>
            {mediaItems.length} {mediaItems.length === 1 ? "photo" : "items"}
          </span>
        )}
      </div>

      {current ? (
        <div className="event-details-slide" key={`${activeIndex}-${current.src}`}>
          {current.type === "video" ? (
            <video
              src={current.src}
              controls
              playsInline
              onEnded={() => {
                setSlideState({
                  eventId,
                  index: (activeIndex + 1) % mediaItems.length,
                  playing: true,
                });
              }}
            />
          ) : (
            <img
              src={current.src}
              alt={current.label || `Event picture ${activeIndex + 1}`}
            />
          )}
          {current.label && (
            <div className="event-details-slide-caption">{current.label}</div>
          )}
        </div>
      ) : (
        <div className="event-details-gallery-empty">
          <i className="fa-regular fa-images" />
          <strong>Event Pictures</strong>
          <p>Event highlights and photos will appear here.</p>
        </div>
      )}

      <div className="event-details-gallery-controls">
        <button
          type="button"
          aria-label="Previous picture"
          disabled={mediaItems.length < 2}
          onClick={() => goToSlide(-1)}
        >
          <i className="fa-solid fa-chevron-left" />
        </button>

        <button
          type="button"
          aria-label={playing ? "Pause slideshow" : "Play slideshow"}
          disabled={mediaItems.length < 2 || current?.type === "video"}
          onClick={() => setSlideState({ eventId, index: activeIndex, playing: !playing })}
        >
          <i className={`fa-solid fa-${playing ? "pause" : "play"}`} />
        </button>

        <span>{mediaItems.length ? `${activeIndex + 1} / ${mediaItems.length}` : "0 / 0"}</span>

        <button
          type="button"
          aria-label="Next picture"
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
              key={`${item.src}-${index}`}
              className={index === activeIndex ? "selected" : ""}
              onClick={() => setSlideState({ eventId, index, playing: false })}
              aria-label={`View picture ${index + 1}`}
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
