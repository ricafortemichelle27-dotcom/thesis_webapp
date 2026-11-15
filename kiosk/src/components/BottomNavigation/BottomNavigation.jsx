import { useNavigate } from "react-router-dom";

import "./BottomNavigation.css";


function BottomNavigation({ activePage = "home" }) {

    const navigate = useNavigate();


    const goToHome = () => {
        navigate("/");
    };


    const goToEvents = () => {
        navigate("/events");
    };


    return (

        <nav className="kiosk-bottom-navigation">


            {/* HOME */}

            <button
                className={`kiosk-nav-item ${
                    activePage === "home"
                        ? "active"
                        : ""
                }`}
                type="button"
                aria-label="Home"
                onClick={goToHome}
            >

                <div className="kiosk-nav-icon">

                    <i className="fa-solid fa-house"></i>

                </div>

            </button>



            {/* EVENTS */}

            <button
                className={`kiosk-nav-item ${
                    activePage === "events"
                        ? "active"
                        : ""
                }`}
                type="button"
                aria-label="Events"
                onClick={goToEvents}
            >

                <div className="kiosk-nav-icon">

                    <i className="fa-regular fa-calendar-check"></i>

                </div>

            </button>


        </nav>

    );
}


export default BottomNavigation;