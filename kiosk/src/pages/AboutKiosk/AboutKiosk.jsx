import { useNavigate } from "react-router-dom";

import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";
import { HOW_KIOSK_WORKS_STEPS, KEY_FEATURES } from "./data/aboutContent.js";

import "./AboutKiosk.css";

function AboutKiosk() {
  const navigate = useNavigate();

  const handleBack = () => {
    navigate("/");
  };

  return (
    <div className="about-app">
      <div
        className="about-background"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      ></div>

      <div className="about-background-overlay"></div>

      <div className="about-page">
        <main className="about-content">
          <div className="about-top">
            <button
              className="about-back-button"
              type="button"
              aria-label="Go back to home"
              onClick={handleBack}
            >
              <i className="fa-solid fa-arrow-left"></i>
            </button>

            <div className="about-school-brand">
              <img
                src={wisLogo}
                alt="Westmead International School Logo"
                className="about-school-logo"
              />

              <div className="about-school-text">
                <div className="about-westmead">WESTMEAD</div>
                <div className="about-international">INTERNATIONAL SCHOOL</div>
              </div>
            </div>
          </div>

          <section className="about-card">
            <div className="about-title-row">
              <span className="about-title-line"></span>
              <h1>ABOUT THE KIOSK</h1>
              <span className="about-title-line"></span>
            </div>

            <p className="about-subtitle">Interactive Biometric-Based Kiosk</p>

            {/* INTRODUCTION */}
            <section className="about-section">
              <div className="about-intro-icon">
                <i className="fa-solid fa-desktop"></i>
              </div>

              <div className="about-intro-title">
                <h2>Interactive Biometric-Based Kiosk</h2>
                <p>Event Attendance Monitoring and Information Management</p>
              </div>

              <p>
                The Interactive Biometric-Based Kiosk is designed to provide
                Westmead International School with a convenient and organized
                way of managing student registration, event information, and
                attendance using biometric technology.
              </p>
            </section>

            {/* PURPOSE */}
            <section className="about-section">
              <div className="about-section-heading">
                <div className="about-section-icon">
                  <i className="fa-solid fa-bullseye"></i>
                </div>
                <h2>PURPOSE OF THE KIOSK</h2>
              </div>

              <p>
                The kiosk is developed to improve the process of monitoring
                attendance during school events. It provides students with an
                accessible platform for viewing event information while helping
                authorized personnel manage attendance records in an organized
                and efficient manner.
              </p>
            </section>

            {/* KEY FEATURES */}
            <section className="about-section">
              <div className="about-section-heading">
                <div className="about-section-icon">
                  <i className="fa-solid fa-list-check"></i>
                </div>
                <h2>KEY FEATURES</h2>
              </div>

              <div className="about-feature-list">
                {KEY_FEATURES.map((feature) => (
                  <div className="about-feature-item" key={feature.title}>
                    <div className="about-feature-icon">
                      <i className={feature.iconClass}></i>
                    </div>

                    <div className="about-feature-text">
                      <h3>{feature.title}</h3>
                      <p>{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* HOW THE KIOSK WORKS */}
            <section className="about-section">
              <div className="about-section-heading">
                <div className="about-section-icon">
                  <i className="fa-solid fa-gears"></i>
                </div>
                <h2>HOW THE KIOSK WORKS</h2>
              </div>

              <div className="about-steps">
                {HOW_KIOSK_WORKS_STEPS.map((step) => (
                  <div className="about-step" key={step.number}>
                    <div className="about-step-number">{step.number}</div>

                    <div className="about-step-content">
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* SCHOOL INFORMATION */}
            <section className="about-school-card">
              <div className="about-school-card-logo">
                <img src={wisLogo} alt="Westmead International School Logo" />
              </div>

              <div className="about-school-card-info">
                <h2>Westmead International School</h2>
                <p>Alangilan, Batangas City</p>
              </div>
            </section>

            {/* FOOTER MESSAGE */}
            <div className="about-footer-message">
              <div className="about-footer-icon">
                <i className="fa-solid fa-fingerprint"></i>
              </div>

              <div>
                <strong>Smart. Simple. Efficient.</strong>
                <p>A better way to manage event attendance.</p>
              </div>
            </div>
          </section>

          <div className="about-bottom-space"></div>
        </main>
      </div>
    </div>
  );
}

export default AboutKiosk;
