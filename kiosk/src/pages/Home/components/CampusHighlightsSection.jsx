/**
 * Renders the rotating campus highlights media carousel and dot indicators.
 */
function CampusHighlightsSection({
  visibleHighlights,
  safeHighlightIndex,
  currentHighlight,
  videoRef,
  onPrevious,
  onNext,
  onSelectIndex,
}) {
  return (
    <section className="home-section highlights-section">
      <div className="home-section-heading">
        <span className="section-accent" />
        <h2>CAMPUS HIGHLIGHTS</h2>
      </div>

      <div className="campus-highlight-card">
        {currentHighlight ? (
          <>
            {currentHighlight.type === "video" ? (
              <video
                ref={videoRef}
                key={currentHighlight.id || currentHighlight.mediaUrl}
                className="highlight-media"
                src={currentHighlight.mediaUrl}
                autoPlay
                muted
                playsInline
                preload="metadata"
                onEnded={onNext}
              />
            ) : (
              <img
                key={currentHighlight.id || currentHighlight.mediaUrl}
                className="highlight-media"
                src={currentHighlight.mediaUrl}
                alt={currentHighlight.title || "Campus highlight"}
              />
            )}

            {(currentHighlight.title || currentHighlight.description) && (
              <div className="highlight-information">
                {currentHighlight.title && <h3>{currentHighlight.title}</h3>}
                {currentHighlight.description && <p>{currentHighlight.description}</p>}
              </div>
            )}

            {visibleHighlights.length > 1 && (
              <>
                <button
                  type="button"
                  className="highlight-arrow highlight-arrow-left"
                  aria-label="Previous highlight"
                  onClick={onPrevious}
                >
                  <i className="fa-solid fa-chevron-left" />
                </button>

                <button
                  type="button"
                  className="highlight-arrow highlight-arrow-right"
                  aria-label="Next highlight"
                  onClick={onNext}
                >
                  <i className="fa-solid fa-chevron-right" />
                </button>
              </>
            )}
          </>
        ) : (
          <div className="highlight-empty-state">
            <div className="highlight-empty-icon">
              <i className="fa-regular fa-images" />
            </div>

            <h3>No Campus Highlights Yet</h3>

            <p>
              Photos and videos published by the
              System Admin will appear here.
            </p>
          </div>
        )}
      </div>

      {visibleHighlights.length > 1 && (
        <div className="highlight-indicators">
          {visibleHighlights.map((highlight, index) => (
            <button
              key={highlight.id || index}
              type="button"
              className={`highlight-dot ${index === safeHighlightIndex ? "active" : ""}`}
              aria-label={`Show highlight ${index + 1}`}
              onClick={() => onSelectIndex(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default CampusHighlightsSection;
