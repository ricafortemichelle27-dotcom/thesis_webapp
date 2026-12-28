import { useEffect, useState } from "react";

/**
 * Slideshow gallery displaying Event Admin-approved event photos and highlight videos.
 */
function EventHighlightsGallery({ eventId, gallery }) {
  const [slideState, setSlideState] = useState(() => ({
    eventId,
    index: 0,
    playing: true,
  }));

  const activeIndex = slideState.eventId === eventId ? slideState.index : 0;
  const rawPlaying = slideState.eventId === eventId ? slideState.playing : true;
  const current = gallery.length ? gallery[activeIndex % gallery.length] : null;
  const playing = rawPlaying && current?.type !== "video";

  useEffect(() => {
    if (!playing || gallery.length < 2 || !current) return;
    const id = setTimeout(() => {
      setSlideState((prev) => ({
        eventId,
        index: ((prev.eventId === eventId ? prev.index : 0) + 1) % gallery.length,
        playing: prev.eventId === eventId ? prev.playing : true,
      }));
    }, 4500);
    return () => clearTimeout(id);
  }, [playing, gallery.length, activeIndex, current, eventId]);

  const goToSlide = (step) => {
    if (gallery.length) {
      setSlideState({
        eventId,
        index: (activeIndex + step + gallery.length) % gallery.length,
        playing: false,
      });
    }
  };

  return (
    <section className="event-details-block event-details-gallery-block">
      <div className="event-details-gallery-heading">
        <h2><i className="fa-solid fa-images" /> Event Highlights</h2>
        <span>{gallery.length} approved</span>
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
                  index: (activeIndex + 1) % gallery.length,
                  playing: true,
                });
              }}
            />
          ) : (
            <img
              src={current.src}
              alt={current.label || `Event highlight ${activeIndex + 1}`}
            />
          )}
          {current.label && (
            <div className="event-details-slide-caption">{current.label}</div>
          )}
        </div>
      ) : (
        <div className="event-details-gallery-empty">
          <i className="fa-regular fa-images" />
          <strong>No approved event media yet</strong>
          <p>Photos and videos approved by the Event Admin will appear here.</p>
        </div>
      )}

      <div className="event-details-gallery-controls">
        <button
          type="button"
          aria-label="Previous highlight"
          disabled={gallery.length < 2}
          onClick={() => goToSlide(-1)}
        >
          <i className="fa-solid fa-chevron-left" />
        </button>

        <button
          type="button"
          aria-label={playing ? "Pause slideshow" : "Play slideshow"}
          disabled={gallery.length < 2 || current?.type === "video"}
          onClick={() => setSlideState({ eventId, index: activeIndex, playing: !playing })}
        >
          <i className={`fa-solid fa-${playing ? "pause" : "play"}`} />
        </button>

        <span>{gallery.length ? `${activeIndex + 1} / ${gallery.length}` : "0 / 0"}</span>

        <button
          type="button"
          aria-label="Next highlight"
          disabled={gallery.length < 2}
          onClick={() => goToSlide(1)}
        >
          <i className="fa-solid fa-chevron-right" />
        </button>
      </div>

      {gallery.length > 1 && (
        <div className="event-details-thumbnails">
          {gallery.map((item, index) => (
            <button
              type="button"
              key={`${item.src}-${index}`}
              className={index === activeIndex ? "selected" : ""}
              onClick={() => setSlideState({ eventId, index, playing: false })}
              aria-label={`View media ${index + 1}`}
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

      <p className="event-details-gallery-note">
        <i className="fa-solid fa-shield-halved" /> Only Event Admin-approved media is displayed.
      </p>
    </section>
  );
}

export default EventHighlightsGallery;
