
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../../components/Header/Header.jsx";
import HamburgerMenu from "../../components/HamburgerMenu/HamburgerMenu.jsx";
import BottomNavigation from "../../components/BottomNavigation/BottomNavigation.jsx";
import backgroundImage from "../../assets/images/background_all.jpg";
import { fetchKioskEvents } from "../../utils/api.js";

import "./Events.css";

function Events() {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [publishedEvents, setPublishedEvents] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    fetchKioskEvents(controller.signal)
      .then((events) => {
        setPublishedEvents(events);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setPublishedEvents([]);
        }
      });

    return () => controller.abort();
  }, []);

  const getLocalDate = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(
      today.getMonth() + 1
    ).padStart(2, "0");
    const day = String(
      today.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const todayDate = getLocalDate();

  const todaysEvents = useMemo(() => {
    return publishedEvents.filter((event) => {
      const date = event?.date || event?.eventDate;

      return (
        event?.id &&
        date === todayDate &&
        event?.published !== false &&
        event?.status !== "draft"
      );
    });
  }, [publishedEvents, todayDate]);

  const upcomingEvents = useMemo(() => {
    return publishedEvents.filter((event) => {
      const date = event?.date || event?.eventDate;

      return (
        event?.id &&
        typeof date === "string" &&
        date > todayDate &&
        event?.published !== false &&
        event?.status !== "draft"
      );
    });
  }, [publishedEvents, todayDate]);

  const normalizedSearch = searchValue
    .trim()
    .toLowerCase();

  const matchesSearch = (event) => {
    if (!normalizedSearch) return true;

    return [
      event?.name,
      event?.title,
      event?.date,
      event?.time,
      event?.startTime,
      event?.endTime,
      event?.venue,
      event?.location,
      event?.description,
    ].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(normalizedSearch)
    );
  };

  const filteredTodaysEvents =
    todaysEvents.filter(matchesSearch);

  const filteredUpcomingEvents =
    upcomingEvents.filter(matchesSearch);

  const noSearchResults =
    Boolean(normalizedSearch) &&
    filteredTodaysEvents.length === 0 &&
    filteredUpcomingEvents.length === 0;

  const getEventName = (event) =>
    event?.name || event?.title || "Event";

  const getEventImage = (event) =>
    event?.imageUrl ||
    event?.image ||
    event?.poster ||
    event?.posterUrl ||
    event?.thumbnail ||
    event?.thumbnailUrl ||
    "";

  const getEventVenue = (event) =>
    event?.venue ||
    event?.location ||
    event?.place ||
    "";

  const getEventTime = (event) => {
    if (event?.time) return event.time;

    if (event?.startTime && event?.endTime) {
      return `${event.startTime} - ${event.endTime}`;
    }

    return event?.startTime || "";
  };

  const openEventAccess = (event) => {
    if (!event?.id) return;

    setMenuOpen(false);

    navigate(`/events/${event.id}/access`, {
      state: { event },
    });
  };

  const renderEventCard = (event, isToday) => {
    const image = getEventImage(event);
    const venue = getEventVenue(event);
    const time = getEventTime(event);

    if (isToday) {
      return (
        <button
          key={event.id}
          type="button"
          className={`today-event-card ${
            image ? "today-event-card-has-image" : ""
          }`}
          onClick={() => openEventAccess(event)}
        >
          {image && (
            <>
              <img
                src={image}
                alt=""
                className="today-event-card-image"
              />
              <div className="today-event-card-gradient" />
            </>
          )}

          <div className="today-event-badge">
            <i className="fa-regular fa-calendar-check" />
            <span>Today's Event</span>
          </div>

          <div className="today-event-info">
            <div className="today-event-main-info">
              <h3>{getEventName(event)}</h3>

              {venue && (
                <div className="today-event-meta">
                  <i className="fa-solid fa-location-dot" />
                  <span>{venue}</span>
                </div>
              )}

              {time && (
                <div className="today-event-meta">
                  <i className="fa-regular fa-clock" />
                  <span>{time}</span>
                </div>
              )}
            </div>

            <span className="today-event-arrow">
              <i className="fa-solid fa-chevron-right" />
            </span>
          </div>
        </button>
      );
    }

    return (
      <button
        key={event.id}
        type="button"
        className="events-card"
        onClick={() => openEventAccess(event)}
      >
        {image && (
          <>
            <img
              src={image}
              alt=""
              className="events-card-image"
            />
            <div className="events-card-image-overlay" />
          </>
        )}

        <div
          className={`events-card-content ${
            image ? "events-card-content-with-image" : ""
          }`}
        >
          <span className="events-card-title">
            {getEventName(event)}
          </span>

          {venue && (
            <span className="events-card-meta">
              <i className="fa-solid fa-location-dot" />
              {venue}
            </span>
          )}

          {time && (
            <span className="events-card-meta">
              <i className="fa-regular fa-clock" />
              {time}
            </span>
          )}
        </div>
      </button>
    );
  };

  const renderEmptyState = (type) => (
    <div className="events-empty-state" role="status">
      <div className="events-empty-icon">
        <i className="fa-regular fa-calendar" />
      </div>

      <h3>
        {type === "today"
          ? "No Events Today"
          : "No Upcoming Events"}
      </h3>

      <p>
        Events will appear here once published
        by the Event Admin.
      </p>
    </div>
  );

  return (
    <div className="app events-app">
      <div
        className="events-background"
        style={{
          backgroundImage: `url(${backgroundImage})`,
        }}
      />

      <div className="events-background-overlay" />

      <div className="events-page">
        <Header
          menuOpen={menuOpen}
          onMenuClick={() =>
            setMenuOpen((previous) => !previous)
          }
        />

        <main className="events-content">
          <section className="events-title-section">
            <h1>EVENTS</h1>

            <div className="events-calendar-icon">
              <i className="fa-regular fa-calendar-check" />
            </div>
          </section>

          <div className="events-search-box">
            <input
              type="text"
              value={searchValue}
              placeholder="Search events"
              aria-label="Search events"
              onChange={(event) =>
                setSearchValue(event.target.value)
              }
            />

            {searchValue ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchValue("")}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            ) : (
              <div className="events-search-icon">
                <i className="fa-solid fa-magnifying-glass" />
              </div>
            )}
          </div>

          {noSearchResults && (
            <div
              className="events-search-message"
              role="status"
            >
              <i className="fa-solid fa-magnifying-glass" />
              <span>No matching events found.</span>
            </div>
          )}

          <section className="events-section">
            <div className="events-section-heading">
              <h2>TODAY'S EVENTS</h2>
              <span className="events-heading-line" />
            </div>

            {filteredTodaysEvents.length > 0 ? (
              <div className="today-events-list">
                {filteredTodaysEvents.map((event) =>
                  renderEventCard(event, true)
                )}
              </div>
            ) : (
              !normalizedSearch &&
              renderEmptyState("today")
            )}
          </section>

          <section className="events-section upcoming-events-section">
            <div className="events-section-heading">
              <h2>UPCOMING EVENTS</h2>
              <span className="events-heading-line" />
            </div>

            {filteredUpcomingEvents.length > 0 ? (
              <div className="events-card-grid">
                {filteredUpcomingEvents.map((event) =>
                  renderEventCard(event, false)
                )}
              </div>
            ) : (
              !normalizedSearch &&
              renderEmptyState("upcoming")
            )}
          </section>

          <div className="events-bottom-space" />
        </main>

        <BottomNavigation activePage="events" />
      </div>

      <HamburgerMenu
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
      />
    </div>
  );
}

export default Events;
