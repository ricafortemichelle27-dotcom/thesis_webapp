import { useNavigate } from "react-router-dom";

import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";

import "./AboutKiosk.css";


function AboutKiosk() {

    const navigate = useNavigate();


    /* =====================================================
       BACK
    ===================================================== */

    const handleBack = () => {
        navigate("/");
    };


    return (

        <div className="about-app">


            {/* =================================================
                BACKGROUND
            ================================================= */}

            <div
                className="about-background"
                style={{
                    backgroundImage: `url(${backgroundImage})`,
                }}
            ></div>


            <div className="about-background-overlay"></div>



            {/* =================================================
                PAGE
            ================================================= */}

            <div className="about-page">


                <main className="about-content">


                    {/* =================================================
                        TOP AREA
                    ================================================= */}

                    <div className="about-top">


                        {/* BACK BUTTON */}

                        <button
                            className="about-back-button"
                            type="button"
                            aria-label="Go back to home"
                            onClick={handleBack}
                        >

                            <i className="fa-solid fa-arrow-left"></i>

                        </button>



                        {/* =================================================
                            SCHOOL BRAND
                        ================================================= */}

                        <div className="about-school-brand">


                            <img
                                src={wisLogo}
                                alt="Westmead International School Logo"
                                className="about-school-logo"
                            />


                            <div className="about-school-text">


                                <div className="about-westmead">
                                    WESTMEAD
                                </div>


                                <div className="about-international">
                                    INTERNATIONAL SCHOOL
                                </div>


                            </div>


                        </div>


                    </div>



                    {/* =================================================
                        MAIN ABOUT CARD
                    ================================================= */}

                    <section className="about-card">


                        {/* =================================================
                            TITLE
                        ================================================= */}

                        <div className="about-title-row">


                            <span className="about-title-line"></span>


                            <h1>
                                ABOUT THE KIOSK
                            </h1>


                            <span className="about-title-line"></span>


                        </div>


                        <p className="about-subtitle">
                            Interactive Biometric-Based Kiosk
                        </p>



                        {/* =================================================
                            INTRODUCTION
                        ================================================= */}

                        <section className="about-section">


                            <div className="about-intro-icon">

                                <i className="fa-solid fa-desktop"></i>

                            </div>


                            <div className="about-intro-title">

                                <h2>
                                    Interactive Biometric-Based Kiosk
                                </h2>

                                <p>
                                    Event Attendance Monitoring and
                                    Information Management
                                </p>

                            </div>


                            <p>
                                The Interactive Biometric-Based Kiosk is
                                designed to provide Westmead International
                                School with a convenient and organized way
                                of managing student registration, event
                                information, and attendance using biometric
                                technology.
                            </p>


                        </section>



                        {/* =================================================
                            PURPOSE
                        ================================================= */}

                        <section className="about-section">


                            <div className="about-section-heading">


                                <div className="about-section-icon">

                                    <i className="fa-solid fa-bullseye"></i>

                                </div>


                                <h2>
                                    PURPOSE OF THE KIOSK
                                </h2>


                            </div>


                            <p>
                                The kiosk is developed to improve the process
                                of monitoring attendance during school events.
                                It provides students with an accessible
                                platform for viewing event information while
                                helping authorized personnel manage attendance
                                records in an organized and efficient manner.
                            </p>


                        </section>



                        {/* =================================================
                            KEY FEATURES
                        ================================================= */}

                        <section className="about-section">


                            <div className="about-section-heading">


                                <div className="about-section-icon">

                                    <i className="fa-solid fa-list-check"></i>

                                </div>


                                <h2>
                                    KEY FEATURES
                                </h2>


                            </div>



                            <div className="about-feature-list">


                                {/* STUDENT REGISTRATION */}

                                <div className="about-feature-item">


                                    <div className="about-feature-icon">

                                        <i className="fa-solid fa-user-plus"></i>

                                    </div>


                                    <div className="about-feature-text">

                                        <h3>
                                            Student Registration
                                        </h3>

                                        <p>
                                            Allows students to register their
                                            required information for use with
                                            the kiosk system.
                                        </p>

                                    </div>


                                </div>



                                {/* BIOMETRIC ENROLLMENT */}

                                <div className="about-feature-item">


                                    <div className="about-feature-icon">

                                        <i className="fa-solid fa-fingerprint"></i>

                                    </div>


                                    <div className="about-feature-text">

                                        <h3>
                                            Biometric Enrollment
                                        </h3>

                                        <p>
                                            Registers fingerprint data that
                                            can be used to identify students
                                            during supported kiosk operations.
                                        </p>

                                    </div>


                                </div>



                                {/* ATTENDANCE MONITORING */}

                                <div className="about-feature-item">


                                    <div className="about-feature-icon">

                                        <i className="fa-solid fa-clipboard-check"></i>

                                    </div>


                                    <div className="about-feature-text">

                                        <h3>
                                            Attendance Monitoring
                                        </h3>

                                        <p>
                                            Records student check-in and
                                            check-out during authorized school
                                            events using biometric
                                            identification.
                                        </p>

                                    </div>


                                </div>



                                {/* EVENT ELIGIBILITY */}

                                <div className="about-feature-item">


                                    <div className="about-feature-icon">

                                        <i className="fa-solid fa-user-check"></i>

                                    </div>


                                    <div className="about-feature-text">

                                        <h3>
                                            Event Eligibility
                                        </h3>

                                        <p>
                                            Helps determine whether a
                                            registered student is eligible
                                            to attend a particular event
                                            based on the event requirements.
                                        </p>

                                    </div>


                                </div>



                                {/* EVENT INFORMATION */}

                                <div className="about-feature-item">


                                    <div className="about-feature-icon">

                                        <i className="fa-regular fa-calendar-check"></i>

                                    </div>


                                    <div className="about-feature-text">

                                        <h3>
                                            Event Information
                                        </h3>

                                        <p>
                                            Displays current and upcoming
                                            school events through the kiosk
                                            interface.
                                        </p>

                                    </div>


                                </div>



                                {/* CERTIFICATE GENERATION */}

                                <div className="about-feature-item">


                                    <div className="about-feature-icon">

                                        <i className="fa-solid fa-certificate"></i>

                                    </div>


                                    <div className="about-feature-text">

                                        <h3>
                                            Certificate Generation
                                        </h3>

                                        <p>
                                            Automatically generates a
                                            certificate for eligible students
                                            who successfully complete the
                                            required event attendance.
                                        </p>

                                    </div>


                                </div>


                            </div>


                        </section>



                        {/* =================================================
                            HOW THE KIOSK WORKS
                        ================================================= */}

                        <section className="about-section">


                            <div className="about-section-heading">


                                <div className="about-section-icon">

                                    <i className="fa-solid fa-gears"></i>

                                </div>


                                <h2>
                                    HOW THE KIOSK WORKS
                                </h2>


                            </div>



                            <div className="about-steps">


                                {/* STEP 1 */}

                                <div className="about-step">


                                    <div className="about-step-number">
                                        1
                                    </div>


                                    <div className="about-step-content">

                                        <h3>
                                            Register
                                        </h3>

                                        <p>
                                            The student enters the required
                                            information and enrolls a
                                            fingerprint in the system.
                                        </p>

                                    </div>


                                </div>



                                {/* STEP 2 */}

                                <div className="about-step">


                                    <div className="about-step-number">
                                        2
                                    </div>


                                    <div className="about-step-content">

                                        <h3>
                                            View Events
                                        </h3>

                                        <p>
                                            Students can view available,
                                            current, and upcoming school
                                            events through the kiosk.
                                        </p>

                                    </div>


                                </div>



                                {/* STEP 3 */}

                                <div className="about-step">


                                    <div className="about-step-number">
                                        3
                                    </div>


                                    <div className="about-step-content">

                                        <h3>
                                            Scan Fingerprint
                                        </h3>

                                        <p>
                                            The registered student scans
                                            a fingerprint during an event
                                            for biometric identification.
                                        </p>

                                    </div>


                                </div>



                                {/* STEP 4 */}

                                <div className="about-step">


                                    <div className="about-step-number">
                                        4
                                    </div>


                                    <div className="about-step-content">

                                        <h3>
                                            Verify Eligibility
                                        </h3>

                                        <p>
                                            The system verifies whether
                                            the identified student is
                                            eligible for the selected event.
                                        </p>

                                    </div>


                                </div>



                                {/* STEP 5 */}

                                <div className="about-step">


                                    <div className="about-step-number">
                                        5
                                    </div>


                                    <div className="about-step-content">

                                        <h3>
                                            Record Attendance
                                        </h3>

                                        <p>
                                            The kiosk records the student's
                                            check-in and check-out information
                                            for the event.
                                        </p>

                                    </div>


                                </div>



                                {/* STEP 6 */}

                                <div className="about-step">


                                    <div className="about-step-number">
                                        6
                                    </div>


                                    <div className="about-step-content">

                                        <h3>
                                            Event Completion &amp;
                                            Certificate Generation
                                        </h3>

                                        <p>
                                            After the required attendance is
                                            completed, the system verifies the
                                            student's attendance and generates
                                            the corresponding event certificate.
                                        </p>

                                    </div>


                                </div>


                            </div>


                        </section>



                        {/* =================================================
                            SCHOOL INFORMATION
                        ================================================= */}

                        <section className="about-school-card">


                            <div className="about-school-card-logo">

                                <img
                                    src={wisLogo}
                                    alt="Westmead International School Logo"
                                />

                            </div>


                            <div className="about-school-card-info">

                                <h2>
                                    Westmead International School
                                </h2>

                                <p>
                                    Alangilan, Batangas City
                                </p>

                            </div>


                        </section>



                        {/* =================================================
                            FOOTER MESSAGE
                        ================================================= */}

                        <div className="about-footer-message">


                            <div className="about-footer-icon">

                                <i className="fa-solid fa-fingerprint"></i>

                            </div>


                            <div>

                                <strong>
                                    Smart. Simple. Efficient.
                                </strong>

                                <p>
                                    A better way to manage event attendance.
                                </p>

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