import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../../components/Header/Header.jsx";
import HamburgerMenu from "../../components/HamburgerMenu/HamburgerMenu.jsx";
import BottomNavigation from "../../components/BottomNavigation/BottomNavigation.jsx";
import backgroundImage from "../../assets/images/background_all.jpg";
import { useKioskEventsList } from "./hooks/useKioskEventsList.js";
import { EventsEmptyState, KioskEventCard } from "./components/EventListCards.jsx";

import "./Events.css";

function Events() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const {
    searchValue,
    setSearchValue,
    normalizedSearch,
    filteredTodaysEvents,
    filteredUpcomingEvents,
    noSearchResults,
  } = useKioskEventsList();

  const openEventAccess = (event) => {
    if (!event?.id) return;

    setMenuOpen(false);
    navigate(`/events/${event.id}/access`, {
      state: { event },
    });
  };

  return (
    <div className="app events-app">
      <div
        className="events-background"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />

      <div className="events-background-overlay" />

      <div className="events-page">
        <Header
          menuOpen={menuOpen}
          onMenuClick={() => setMenuOpen((previous) => !previous)}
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
              onChange={(event) => setSearchValue(event.target.value)}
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
            <div className="events-search-message" role="status">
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
                {filteredTodaysEvents.map((event) => (
                  <KioskEventCard
                    key={event.id}
                    event={event}
                    isToday
                    onSelect={openEventAccess}
                  />
                ))}
              </div>
            ) : (
              !normalizedSearch && <EventsEmptyState type="today" />
            )}
          </section>

          <section className="events-section upcoming-events-section">
            <div className="events-section-heading">
              <h2>UPCOMING EVENTS</h2>
              <span className="events-heading-line" />
            </div>

            {filteredUpcomingEvents.length > 0 ? (
              <div className="events-card-grid">
                {filteredUpcomingEvents.map((event) => (
                  <KioskEventCard
                    key={event.id}
                    event={event}
                    isToday={false}
                    onSelect={openEventAccess}
                  />
                ))}
              </div>
            ) : (
              !normalizedSearch && <EventsEmptyState type="upcoming" />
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
