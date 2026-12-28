import { useNavigate } from "react-router-dom";

import backgroundImage from "../../assets/images/background_all.jpg";
import {
  COLLECTED_INFORMATION_ITEMS,
  DATA_PRIVACY_SECTIONS,
} from "./data/privacySections.js";

import "./DataPrivacy.css";

function DataPrivacy() {
  const navigate = useNavigate();

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div className="privacy-app">
      <div
        className="privacy-background"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      ></div>

      <div className="privacy-background-overlay"></div>

      <div className="privacy-page">
        <header className="privacy-header">
          <button
            className="privacy-back-button"
            type="button"
            aria-label="Go back"
            onClick={handleBack}
          >
            <i className="fa-solid fa-arrow-left"></i>
          </button>

          <div className="privacy-header-title">
            <h1>DATA PRIVACY</h1>
            <div className="privacy-title-line"></div>
          </div>

          <div className="privacy-header-spacer"></div>
        </header>

        <main className="privacy-content">
          <div className="privacy-card">
            <section className="privacy-section">
              <h2>Privacy Notice</h2>
              <p>
                Westmead International School respects and protects the privacy
                of its students. In accordance with the{" "}
                <strong>Data Privacy Act of 2012 (Republic Act No. 10173)</strong>
                , personal information collected through this kiosk will be
                processed only for legitimate and authorized school purposes.
              </p>
            </section>

            <section className="privacy-section">
              <h2>Information We Collect</h2>
              <p>
                The Interactive Biometric-Based Kiosk may collect and process
                the following information:
              </p>

              <ul className="privacy-list">
                {COLLECTED_INFORMATION_ITEMS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            {DATA_PRIVACY_SECTIONS.map((section) => (
              <section className="privacy-section" key={section.id}>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
              </section>
            ))}
          </div>

          <div className="privacy-bottom-space"></div>
        </main>
      </div>
    </div>
  );
}

export default DataPrivacy;
