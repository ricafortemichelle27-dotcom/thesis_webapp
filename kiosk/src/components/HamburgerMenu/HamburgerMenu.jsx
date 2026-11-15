import { useNavigate } from "react-router-dom";

import "./HamburgerMenu.css";

function HamburgerMenu({ isOpen, onClose }) {

    const navigate = useNavigate();


    /* =====================================================
       NAVIGATION
    ===================================================== */

    const goToPage = (path) => {
        onClose();
        navigate(path);
    };


    return (
        <>

            {/* =================================================
                BACKGROUND OVERLAY
            ================================================= */}

            <div
                className={`kiosk-menu-overlay ${
                    isOpen ? "show" : ""
                }`}
                onClick={onClose}
                aria-hidden="true"
            ></div>


            {/* =================================================
                MENU PANEL
            ================================================= */}

            <aside
                className={`kiosk-hamburger-menu ${
                    isOpen ? "show" : ""
                }`}
                aria-hidden={!isOpen}
            >

                <div className="kiosk-menu-title-area">

                    <h3 className="kiosk-menu-title">
                        MENU
                    </h3>

                    <div className="kiosk-menu-title-line"></div>

                </div>


                {/* REGISTER / ENROLL */}

                <button
                    className="kiosk-menu-option"
                    type="button"
                    onClick={() =>
                        goToPage("/registration")
                    }
                >
                    <span>
                        Register/Enroll
                    </span>

                    <i className="fa-solid fa-chevron-right"></i>
                </button>


                {/* ABOUT THE KIOSK */}

                <button
                    className="kiosk-menu-option"
                    type="button"
                    onClick={() =>
                        goToPage("/about-kiosk")
                    }
                >
                    <span>
                        About the Kiosk
                    </span>

                    <i className="fa-solid fa-chevron-right"></i>
                </button>


            </aside>

        </>
    );
}

export default HamburgerMenu;