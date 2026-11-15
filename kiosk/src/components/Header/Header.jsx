import wisLogo from "../../assets/images/wis_logo.png";

import "./Header.css";

function Header({ menuOpen, onMenuClick }) {
    return (
        <header className="kiosk-header">

            <div className="kiosk-school-info">

                <div className="kiosk-logo-circle">
                    <img
                        src={wisLogo}
                        alt="Westmead International School Logo"
                    />
                </div>

                <div className="kiosk-school-text">
                    <h2>
                        Westmead International School
                    </h2>

                    <p>
                        Alangilan, Batangas City
                    </p>
                </div>

            </div>

            <button
                className="kiosk-menu-button"
                type="button"
                aria-label={
                    menuOpen
                        ? "Close menu"
                        : "Open menu"
                }
                aria-expanded={menuOpen}
                onClick={onMenuClick}
            >
                <i className="fa-solid fa-bars"></i>
            </button>

        </header>
    );
}

export default Header;