import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../../components/Header/Header.jsx";
import HamburgerMenu from "../../components/HamburgerMenu/HamburgerMenu.jsx";
import backgroundImage from "../../assets/images/background_all.jpg";
import { isPublished } from "./utils/homeMappers.js";
import { useKioskHomeData } from "./hooks/useKioskHomeData.js";
import TodaysEventsSection from "./components/TodaysEventsSection.jsx";
import EventsShelfSection from "./components/EventsShelfSection.jsx";
import MissionVisionSection from "./components/MissionVisionSection.jsx";

import "./Home.css";

function Home() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const { happeningNowEvent, slidableEvents, todayDate } = useKioskHomeData();

  const toggleMenu = () => setMenuOpen((previous) => !previous);
  const closeMenu = () => setMenuOpen(false);

  const openEventDetails = (event) => {
    if (!event?.id || event.temporary === true || !isPublished(event)) {
      return;
    }

    closeMenu();
    navigate(`/events/${event.id}`, {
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
            happeningNowEvent={happeningNowEvent}
            onOpenEvent={openEventDetails}
          />

          <EventsShelfSection
            events={slidableEvents}
            todayDate={todayDate}
            onOpenEvent={openEventDetails}
          />

          <MissionVisionSection />

          <div className="home-bottom-space" />
        </main>
      </div>

      <HamburgerMenu isOpen={menuOpen} onClose={closeMenu} />
    </div>
  );
}

export default Home;
