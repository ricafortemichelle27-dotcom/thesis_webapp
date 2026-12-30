import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import KioskRouteTransition from "./components/RouteTransition/KioskRouteTransition.jsx";
import BackgroundAttendanceOverlay from "./components/BackgroundAttendance/BackgroundAttendanceOverlay.jsx";
import { useDesktopWindowControls } from "./hooks/useDesktopWindowControls.js";

import Home from "./pages/Home/Home.jsx";
import Events from "./pages/Events/Events.jsx";
import Registration from "./pages/Registration/Registration.jsx";
import AboutKiosk from "./pages/AboutKiosk/AboutKiosk.jsx";
import EventDetails from "./pages/EventDetails/EventDetails.jsx";
import EventAccess from "./pages/EventAccess/EventAccess.jsx";
import FingerprintScan from "./pages/FingerprintScan/FingerprintScan.jsx";
import DataPrivacy from "./pages/DataPrivacy/DataPrivacy.jsx";

import "./App.css";


function App() {
    useDesktopWindowControls();

    useEffect(() => {
        const updateScale = () => {
            const vw = window.innerWidth || 1080;
            const vh = window.innerHeight || 1920;
            const scale = vw > 440 ? Math.min(vw / 440, vh / 760) : 1;
            document.documentElement.style.setProperty("--kiosk-zoom", String(scale));
        };
        updateScale();
        window.addEventListener("resize", updateScale);
        return () => window.removeEventListener("resize", updateScale);
    }, []);

    return (
        <>
            <BackgroundAttendanceOverlay />
            <KioskRouteTransition
                renderRoutes={(routeLocation) => (
                    <Routes location={routeLocation}>
                        <Route path="/" element={<Home />} />
                        <Route path="/events" element={<Events />} />
                        <Route path="/registration" element={<Registration />} />
                        <Route path="/data-privacy" element={<DataPrivacy />} />
                        <Route path="/about-kiosk" element={<AboutKiosk />} />

                        {/* =============================================
                            EVENT ACCESS
                        ============================================= */}
                        <Route path="/events/:eventId/access" element={<EventAccess />} />

                        {/* =============================================
                            EVENT DETAILS
                        ============================================= */}
                        <Route path="/events/:eventId" element={<EventDetails />} />

                        {/* =============================================
                            EVENT FINGERPRINT SCAN
                        ============================================= */}
                        <Route path="/events/:eventId/scan" element={<FingerprintScan />} />

                        {/* =============================================
                            GENERAL FINGERPRINT SCAN
                        ============================================= */}
                        <Route path="/fingerprint-scan" element={<FingerprintScan />} />
                    </Routes>
                )}
            />
        </>
    );
}


export default App;
