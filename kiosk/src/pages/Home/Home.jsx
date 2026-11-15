
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../../components/Header/Header.jsx";
import HamburgerMenu from "../../components/HamburgerMenu/HamburgerMenu.jsx";
import BottomNavigation from "../../components/BottomNavigation/BottomNavigation.jsx";
import { fetchKioskEvents } from "../../utils/api.js";

import backgroundImage from "../../assets/images/background_all.jpg";
import "./Home.css";

/* ==========================================
   DATE HELPER
========================================== */

function getLocalDate() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/* ==========================================
   PUBLISHED CONTENT HELPER
========================================== */

function isPublished(item) {
  return (
    item?.published === true ||
    item?.isPublished === true ||
    item?.status === "published" ||
    item?.status === "approved"
  );
}

/* ==========================================
   HOME COMPONENT
========================================== */

function Home() {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeHighlight, setActiveHighlight] = useState(0);
  const [todayDate, setTodayDate] = useState(getLocalDate);

  const videoRef = useRef(null);

  const [publishedEvents, setPublishedEvents] = useState([]);
  const [campusHighlights, setCampusHighlights] = useState([]);
  const [schoolUpdates, setSchoolUpdates] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    fetchKioskEvents(controller.signal)
      .then((events) => {
        setPublishedEvents(events);
        setCampusHighlights(
          events
            .filter((event) => Boolean(event.imageUrl || event.logoUrl))
            .map((event) => ({
              id: `highlight-${event.id}`,
              published: true,
              type: "image",
              mediaUrl: event.imageUrl || event.logoUrl,
              title: event.name || event.title,
              description: [event.date, event.venue].filter(Boolean).join(" • "),
            }))
        );
        setSchoolUpdates(
          events
            .filter((event) => Boolean(event.name || event.description))
            .slice(0, 5)
            .map((event) => ({
              id: `update-${event.id}`,
              published: true,
              title: event.name || event.title || "Upcoming Event",
              message:
                event.description ||
                [
                  event.date,
                  event.startTime && event.endTime
                    ? `${event.startTime} - ${event.endTime}`
                    : event.startTime,
                  event.venue,
                ]
                  .filter(Boolean)
                  .join(" • "),
            }))
        );
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setPublishedEvents([]);
        }
      });

    return () => controller.abort();
  }, []);

  /* ========================================
     FILTER PUBLISHED EVENTS
  ======================================== */

  const todaysEvents = publishedEvents.filter((event) => {
    if (!event?.id || event.temporary === true) {
      return false;
    }

    const eventDate = event.date || event.eventDate;

    return (
      eventDate === todayDate &&
      isPublished(event)
    );
  });

  /* ========================================
     FILTER SYSTEM ADMIN CONTENT
  ======================================== */

  const visibleHighlights = campusHighlights.filter(
    (highlight) =>
      isPublished(highlight) &&
      ["image", "video"].includes(highlight.type) &&
      Boolean(highlight.mediaUrl)
  );

  const visibleUpdates = schoolUpdates.filter(
    (update) =>
      isPublished(update) &&
      Boolean(update.title || update.message)
  );

  const safeHighlightIndex =
    visibleHighlights.length > 0 ? activeHighlight % visibleHighlights.length : 0;

  const currentHighlight =
    visibleHighlights[safeHighlightIndex] || null;

  /* ========================================
     UPDATE LOCAL DATE
  ======================================== */

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTodayDate(getLocalDate());
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  /* ========================================
     AUTOMATIC IMAGE SLIDESHOW
  ======================================== */

  useEffect(() => {
    if (
      visibleHighlights.length <= 1 ||
      !currentHighlight ||
      currentHighlight.type === "video"
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setActiveHighlight(
        (index) =>
          (index + 1) % visibleHighlights.length
      );
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [
    safeHighlightIndex,
    currentHighlight,
    visibleHighlights.length
  ]);

  /* ========================================
     VIDEO AUTOPLAY
  ======================================== */

  useEffect(() => {
    if (currentHighlight?.type !== "video") {
      return;
    }

    const video = videoRef.current;

    if (!video) return;

    video.currentTime = 0;

    video.play().catch(() => {
      // Autoplay may be blocked by the browser.
    });
  }, [currentHighlight]);

  /* ========================================
     MENU
  ======================================== */

  const toggleMenu = () => {
    setMenuOpen((previous) => !previous);
  };

  const closeMenu = () => {
    setMenuOpen(false);
  };

  /* ========================================
     EVENT ACCESS
  ======================================== */

  const openEventAccess = (event) => {
    if (
      !event?.id ||
      event.temporary === true ||
      !isPublished(event)
    ) {
      return;
    }

    closeMenu();

    navigate(`/events/${event.id}/access`, {
      state: { event }
    });
  };

  /* ========================================
     SLIDESHOW CONTROLS
  ======================================== */

  const showPreviousHighlight = () => {
    if (visibleHighlights.length <= 1) return;

    setActiveHighlight(
      (index) =>
        (index - 1 + visibleHighlights.length) %
        visibleHighlights.length
    );
  };

  const showNextHighlight = () => {
    if (visibleHighlights.length <= 1) return;

    setActiveHighlight(
      (index) =>
        (index + 1) % visibleHighlights.length
    );
  };

  /* ========================================
     EVENT DISPLAY HELPERS
  ======================================== */

  const getEventImage = (event) =>
    event.imageUrl ||
    event.image ||
    event.poster ||
    event.posterUrl ||
    event.thumbnail ||
    "";

  const getEventTime = (event) => {
    if (event.time) return event.time;

    if (event.startTime && event.endTime) {
      return `${event.startTime} - ${event.endTime}`;
    }

    return event.startTime || "";
  };

  /* ========================================
     RENDER
  ======================================== */

  return (
    <div className="app home-app">
      <div
        className="home-background"
        style={{
          backgroundImage: `url(${backgroundImage})`
        }}
      />

      <div className="home-background-overlay" />

      <div className="home-page">
        <Header
          menuOpen={menuOpen}
          onMenuClick={toggleMenu}
        />

        <main className="home-content">
          {/* WELCOME */}

          <section className="welcome-section">
            <div className="welcome-text">
              <h3>Welcome!</h3>
              <h1>WESTMEDIANS!</h1>
            </div>
          </section>

          {/* TODAY'S EVENT */}

          <section className="home-section today-section">
            <div className="home-section-heading">
              <span className="section-accent" />
              <h2>TODAY'S EVENT</h2>
            </div>

            {todaysEvents.length > 0 ? (
              <div className="today-events-list">
                {todaysEvents.map((event) => {
                  const image = getEventImage(event);
                  const time = getEventTime(event);

                  return (
                    <button
                      key={event.id}
                      type="button"
                      className="today-event-card"
                      onClick={() => openEventAccess(event)}
                    >
                      {image ? (
                        <img
                          className="today-event-background-image"
                          src={image}
                          alt=""
                        />
                      ) : (
                        <div className="today-event-image-placeholder">
                          <i className="fa-regular fa-calendar-check" />
                        </div>
                      )}

                      <div className="today-event-gradient" />

                      <div className="today-event-badge">
                        <i className="fa-regular fa-calendar-check" />
                        <span>Today's Event</span>
                      </div>

                      <div className="today-event-arrow">
                        <i className="fa-solid fa-chevron-right" />
                      </div>

                      <div className="today-event-overlay-information">
                        <h3>
                          {event.name ||
                            event.title ||
                            "School Event"}
                        </h3>

                        <div className="today-event-overlay-meta">
                          {(event.venue || event.location) && (
                            <div>
                              <i className="fa-solid fa-location-dot" />
                              <span>
                                {event.venue || event.location}
                              </span>
                            </div>
                          )}

                          {time && (
                            <div>
                              <i className="fa-regular fa-clock" />
                              <span>{time}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                className="today-event-empty"
                role="status"
              >
                <div className="today-empty-icon">
                  <i className="fa-regular fa-calendar-check" />
                </div>

                <div className="today-empty-information">
                  <h3>No Event Available Today</h3>
                  <p>
                    Today's scheduled school event will
                    appear here once published by the
                    Event Admin.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* CAMPUS HIGHLIGHTS */}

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
                      key={
                        currentHighlight.id ||
                        currentHighlight.mediaUrl
                      }
                      className="highlight-media"
                      src={currentHighlight.mediaUrl}
                      autoPlay
                      muted
                      playsInline
                      preload="metadata"
                      onEnded={showNextHighlight}
                    />
                  ) : (
                    <img
                      key={
                        currentHighlight.id ||
                        currentHighlight.mediaUrl
                      }
                      className="highlight-media"
                      src={currentHighlight.mediaUrl}
                      alt={
                        currentHighlight.title ||
                        "Campus highlight"
                      }
                    />
                  )}

                  {(currentHighlight.title ||
                    currentHighlight.description) && (
                    <div className="highlight-information">
                      {currentHighlight.title && (
                        <h3>{currentHighlight.title}</h3>
                      )}

                      {currentHighlight.description && (
                        <p>{currentHighlight.description}</p>
                      )}
                    </div>
                  )}

                  {visibleHighlights.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="highlight-arrow highlight-arrow-left"
                        aria-label="Previous highlight"
                        onClick={showPreviousHighlight}
                      >
                        <i className="fa-solid fa-chevron-left" />
                      </button>

                      <button
                        type="button"
                        className="highlight-arrow highlight-arrow-right"
                        aria-label="Next highlight"
                        onClick={showNextHighlight}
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
                    className={`highlight-dot ${
                      index === safeHighlightIndex
                        ? "active"
                        : ""
                    }`}
                    aria-label={`Show highlight ${index + 1}`}
                    onClick={() => setActiveHighlight(index)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* SCHOOL UPDATES */}

          <section className="home-section updates-section">
            <div className="home-section-heading">
              <span className="section-accent" />
              <h2>SCHOOL UPDATES</h2>
            </div>

            <div className="school-updates-container">
              {visibleUpdates.length > 0 ? (
                visibleUpdates.map((update) => (
                  <article
                    key={update.id}
                    className="school-update-card"
                  >
                    <div className="school-update-icon">
                      <i className="fa-solid fa-bullhorn" />
                    </div>

                    <div className="school-update-content">
                      <h3>{update.title}</h3>
                      <p>{update.message}</p>
                    </div>
                  </article>
                ))
              ) : (
                <div className="school-update-empty">
                  <div className="school-update-icon">
                    <i className="fa-solid fa-bullhorn" />
                  </div>

                  <div className="school-update-content">
                    <h3>No School Updates Yet</h3>

                    <p>
                      Announcements published by the
                      System Admin will appear here.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          <div className="home-bottom-space" />
        </main>

        <BottomNavigation activePage="home" />
      </div>

      <HamburgerMenu
        isOpen={menuOpen}
        onClose={closeMenu}
      />
    </div>
  );
}

export default Home;
