import { useNavigate } from "react-router-dom";

import backgroundImage from "../../assets/images/background_all.jpg";

import "./DataPrivacy.css";


function DataPrivacy() {

    const navigate = useNavigate();


    /* =====================================================
       BACK
    ===================================================== */

    const handleBack = () => {
        navigate(-1);
    };


    return (

        <div className="privacy-app">


            {/* =================================================
                BACKGROUND
            ================================================= */}

            <div
                className="privacy-background"
                style={{
                    backgroundImage:
                        `url(${backgroundImage})`,
                }}
            ></div>


            <div className="privacy-background-overlay"></div>



            {/* =================================================
                PAGE
            ================================================= */}

            <div className="privacy-page">


                {/* =================================================
                    HEADER
                ================================================= */}

                <header className="privacy-header">


                    {/* BACK BUTTON */}

                    <button
                        className="privacy-back-button"
                        type="button"
                        aria-label="Go back"
                        onClick={handleBack}
                    >

                        <i className="fa-solid fa-arrow-left"></i>

                    </button>



                    {/* PAGE TITLE */}

                    <div className="privacy-header-title">

                        <h1>
                            DATA PRIVACY
                        </h1>

                        <div className="privacy-title-line"></div>

                    </div>



                    {/* SPACER */}

                    <div className="privacy-header-spacer"></div>


                </header>



                {/* =================================================
                    SCROLLABLE CONTENT
                ================================================= */}

                <main className="privacy-content">


                    <div className="privacy-card">


                        {/* =========================================
                            PRIVACY NOTICE
                        ========================================= */}

                        <section className="privacy-section">

                            <h2>
                                Privacy Notice
                            </h2>


                            <p>
                                Westmead International School respects
                                and protects the privacy of its students.
                                In accordance with the{" "}

                                <strong>
                                    Data Privacy Act of 2012
                                    (Republic Act No. 10173)
                                </strong>

                                , personal information collected through
                                this kiosk will be processed only for
                                legitimate and authorized school purposes.
                            </p>

                        </section>



                        {/* =========================================
                            INFORMATION WE COLLECT
                        ========================================= */}

                        <section className="privacy-section">

                            <h2>
                                Information We Collect
                            </h2>


                            <p>
                                The Interactive Biometric-Based Kiosk
                                may collect and process the following
                                information:
                            </p>


                            <ul className="privacy-list">

                                <li>
                                    Full Name
                                </li>

                                <li>
                                    Student Number
                                </li>

                                <li>
                                    Email Address
                                </li>

                                <li>
                                    Program/Course
                                </li>

                                <li>
                                    Year Level
                                </li>

                                <li>
                                    Department
                                </li>

                                <li>
                                    Fingerprint/Biometric Data
                                </li>

                                <li>
                                    Event Attendance Records
                                </li>

                            </ul>

                        </section>



                        {/* =========================================
                            HOW INFORMATION IS USED
                        ========================================= */}

                        <section className="privacy-section">

                            <h2>
                                How Your Information Is Used
                            </h2>


                            <p>
                                The collected information is used for
                                student registration, event eligibility
                                verification, fingerprint-based attendance
                                monitoring, check-in and check-out recording,
                                event completion verification, certificate
                                processing, and other authorized
                                event-management functions.
                            </p>

                        </section>



                        {/* =========================================
                            BIOMETRIC INFORMATION
                        ========================================= */}

                        <section className="privacy-section">

                            <h2>
                                Biometric Information
                            </h2>


                            <p>
                                Fingerprint data is used to identify
                                registered students during supported
                                kiosk operations, including event
                                attendance. Biometric information should
                                be securely stored and accessible only
                                to authorized personnel.
                            </p>

                        </section>



                        {/* =========================================
                            DATA SECURITY
                        ========================================= */}

                        <section className="privacy-section">

                            <h2>
                                Data Security
                            </h2>


                            <p>
                                Appropriate administrative, technical,
                                and physical security measures should be
                                implemented to protect personal and
                                biometric information against unauthorized
                                access, disclosure, alteration, or loss.
                            </p>

                        </section>



                        {/* =========================================
                            PRIVACY RIGHTS
                        ========================================= */}

                        <section className="privacy-section">

                            <h2>
                                Your Privacy Rights
                            </h2>


                            <p>
                                Students may exercise applicable rights
                                under the Data Privacy Act, including
                                requesting access to or correction of
                                their personal information and raising
                                concerns regarding the processing of
                                their data.
                            </p>

                        </section>



                        {/* =========================================
                            CONTACT
                        ========================================= */}

                        <section className="privacy-section">

                            <h2>
                                Contact / Privacy Concerns
                            </h2>


                            <p>
                                For questions or concerns regarding
                                personal information collected through
                                the kiosk, please contact the designated
                                school office or Data Protection Officer.
                            </p>

                        </section>


                    </div>



                    <div className="privacy-bottom-space"></div>


                </main>


            </div>


        </div>

    );
}


export default DataPrivacy;