import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../../components/Header/Header.jsx";
import HamburgerMenu from "../../components/HamburgerMenu/HamburgerMenu.jsx";
import BottomNavigation from "../../components/BottomNavigation/BottomNavigation.jsx";
import backgroundImage from "../../assets/images/background_all.jpg";
import { isPublished } from "./utils/homeMappers.js";
import { useKioskHomeData } from "./hooks/useKioskHomeData.js";
import TodaysEventsSection from "./components/TodaysEventsSection.jsx";
import CampusHighlightsSection from "./components/CampusHighlightsSection.jsx";
import SchoolUpdatesSection from "./components/SchoolUpdatesSection.jsx";

import "./Home.css";

function Home() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const {
    todaysEvents,
    visibleHighlights,
    visibleUpdates,
    safeHighlightIndex,
    currentHighlight,
    videoRef,
    setActiveHighlight,
    showPreviousHighlight,
    showNextHighlight,
  } = useKioskHomeData();

  const toggleMenu = () => setMenuOpen((previous) => !previous);
  const closeMenu = () => setMenuOpen(false);

  const openEventAccess = (event) => {
    if (!event?.id || event.temporary === true || !isPublished(event)) {
      return;
    }

    closeMenu();
    navigate(`/events/${event.id}/access`, {
      state: { event },
    });
  };

  return (
    <div className="app home-app">
      <div
        className="home-background"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />

      <div className="home-background-overlay" />

      <div className="home-page">
        <Header menuOpen={menuOpen} onMenuClick={toggleMenu} />

        <main className="home-content">
          <section className="welcome-section">
            <div className="welcome-text">
              <h3>Welcome!</h3>
              <h1>WESTMEDIANS!</h1>
            </div>
          </section>

          <TodaysEventsSection
            todaysEvents={todaysEvents}
            onOpenEventAccess={openEventAccess}
          />

          <CampusHighlightsSection
            visibleHighlights={visibleHighlights}
            safeHighlightIndex={safeHighlightIndex}
            currentHighlight={currentHighlight}
            videoRef={videoRef}
            onPrevious={showPreviousHighlight}
            onNext={showNextHighlight}
            onSelectIndex={setActiveHighlight}
          />

          <SchoolUpdatesSection visibleUpdates={visibleUpdates} />

          <div className="home-bottom-space" />
        </main>

        <BottomNavigation activePage="home" />
      </div>

      <HamburgerMenu isOpen={menuOpen} onClose={closeMenu} />
    </div>
  );
}

export default Home;
