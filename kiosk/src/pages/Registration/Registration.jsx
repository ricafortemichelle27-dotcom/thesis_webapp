import { useState } from "react";
import { useNavigate } from "react-router-dom";

import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";
import { buildStudentProfileFromForm } from "../../utils/api.js";

import "./Registration.css";

function Registration() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        fullName: "",
        studentNumber: "",
        email: "",
        program: "",
        yearLevel: "",
        department: "",
    });

    const [privacyOpen, setPrivacyOpen] = useState(false);
    const [privacyAccepted, setPrivacyAccepted] = useState(false);

    const [programSearch, setProgramSearch] = useState("");

    const [programDropdownOpen, setProgramDropdownOpen] =
        useState(false);

    const [yearDropdownOpen, setYearDropdownOpen] =
        useState(false);

    const [departmentDropdownOpen, setDepartmentDropdownOpen] =
        useState(false);

    const programOptions = [
        "AB Economics",
        "BS Entrepreneurship",
        "BS Real Estate Management",
        "BS Accountancy",
        "BS Business Administration – Business Economics",
        "BS Business Administration – Human Resource Management",
        "BS Customs Administration",
        "BS Business Administration – Marketing Management",

        "BS Civil Engineering",
        "BS Computer Engineering",
        "BS Electrical Engineering",
        "BS Electronics Engineering",
        "BS Industrial Engineering",
        "BS Mechanical Engineering",

        "BS Tourism Management",
        "BS Hospitality Management",

        "BA Communication",
        "BS Psychology",
        "BA English Language Studies",
        "BS Public Administration",
        "BA Political Science",
        "BS Mathematics",
        "BS Sociology",

        "BS Criminology",

        "Bachelor of Secondary Education – Mathematics",
        "Bachelor of Secondary Education – English",
        "Bachelor of Secondary Education – Science",
        "Bachelor of Early Childhood Education",

        "BS Information Technology",
        "BS Computer Science",
    ];

    const yearLevelOptions = [
        "1st Year",
        "2nd Year",
        "3rd Year",
        "4th Year",
        "5th Year",
    ];

    const departmentOptions = [
        "SEBA",
        "COE",
        "CTHM",
        "CAS",
        "SOC",
        "CTE",
        "CITCS",
    ];

    const filteredPrograms = programOptions.filter((program) =>
        program
            .toLowerCase()
            .includes(programSearch.trim().toLowerCase())
    );

    const handleInputChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
        }));
    };

    const closeAllDropdowns = () => {
        setProgramDropdownOpen(false);
        setYearDropdownOpen(false);
        setDepartmentDropdownOpen(false);
    };

    const handleProgramSearch = (event) => {
        const value = event.target.value;

        setProgramSearch(value);

        setFormData((previousData) => ({
            ...previousData,
            program: "",
        }));

        setProgramDropdownOpen(true);
        setYearDropdownOpen(false);
        setDepartmentDropdownOpen(false);
    };

    const selectProgram = (program) => {
        setProgramSearch(program);

        setFormData((previousData) => ({
            ...previousData,
            program,
        }));

        setProgramDropdownOpen(false);
    };

    const toggleProgramDropdown = () => {
        setProgramDropdownOpen(
            (previousState) => !previousState
        );

        setYearDropdownOpen(false);
        setDepartmentDropdownOpen(false);
    };

    const selectYearLevel = (yearLevel) => {
        setFormData((previousData) => ({
            ...previousData,
            yearLevel,
        }));

        setYearDropdownOpen(false);
    };

    const toggleYearDropdown = () => {
        setYearDropdownOpen(
            (previousState) => !previousState
        );

        setProgramDropdownOpen(false);
        setDepartmentDropdownOpen(false);
    };

    const selectDepartment = (department) => {
        setFormData((previousData) => ({
            ...previousData,
            department,
        }));

        setDepartmentDropdownOpen(false);
    };

    const toggleDepartmentDropdown = () => {
        setDepartmentDropdownOpen(
            (previousState) => !previousState
        );

        setProgramDropdownOpen(false);
        setYearDropdownOpen(false);
    };

    const handleBack = () => {
        closeAllDropdowns();
        navigate("/");
    };

    const handlePrivacy = (event) => {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }

        closeAllDropdowns();
        setPrivacyOpen(true);
    };

    const closePrivacy = () => {
        setPrivacyOpen(false);
    };

    const acceptPrivacy = () => {
        setPrivacyAccepted(true);
        setPrivacyOpen(false);
    };

    const handlePrivacyOverlayClick = (event) => {
        if (event.target === event.currentTarget) {
            closePrivacy();
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        closeAllDropdowns();

        if (!formData.program) {
            alert(
                "Please select a valid Program / Course from the list."
            );

            setProgramDropdownOpen(true);
            return;
        }

        if (!formData.yearLevel) {
            alert("Please select your Year Level.");

            setYearDropdownOpen(true);
            return;
        }

        if (!formData.department) {
            alert("Please select your Department.");

            setDepartmentDropdownOpen(true);
            return;
        }

        if (!privacyAccepted) {
            setPrivacyOpen(true);
            return;
        }

        const profile = buildStudentProfileFromForm(formData);

        if (!profile.firstname || !profile.lastname) {
            alert("Please enter both your first and last name.");
            return;
        }

        navigate("/fingerprint-scan", {
            state: {
                registrationData: formData,
                studentProfile: profile,
            },
        });
    };

    return (
        <div className="registration-app">

            <div
                className="registration-background"
                style={{
                    backgroundImage: `url(${backgroundImage})`,
                }}
            />

            <div className="registration-background-overlay" />

            <div className="registration-page">

                <main className="registration-content">

                    <div className="registration-top">

                        <button
                            className="registration-back-button"
                            type="button"
                            aria-label="Go back to home"
                            onClick={handleBack}
                        >
                            <i className="fa-solid fa-arrow-left" />
                        </button>

                        <div className="registration-school-brand">

                            <img
                                src={wisLogo}
                                alt="Westmead International School Logo"
                                className="registration-school-logo"
                            />

                            <div className="registration-school-text">

                                <div className="registration-westmead">
                                    WESTMEAD
                                </div>

                                <div className="registration-international">
                                    INTERNATIONAL SCHOOL
                                </div>

                            </div>

                        </div>

                    </div>

                    <section className="registration-card">

                        <div className="registration-title-row">

                            <span className="registration-title-line" />

                            <h1>
                                REGISTRATION
                            </h1>

                            <span className="registration-title-line" />

                        </div>

                        <p className="registration-subtitle">
                            Please fill in your information below.
                        </p>

                        <form
                            className="registration-form"
                            onSubmit={handleSubmit}
                        >

                            {/* FULL NAME */}

                            <div className="registration-field">

                                <label htmlFor="fullName">
                                    <i className="fa-solid fa-user" />
                                    <span>FULL NAME</span>
                                </label>

                                <input
                                    id="fullName"
                                    name="fullName"
                                    type="text"
                                    value={formData.fullName}
                                    placeholder="Enter your full name"
                                    autoComplete="name"
                                    onChange={handleInputChange}
                                    required
                                />

                            </div>

                            {/* STUDENT NUMBER */}

                            <div className="registration-field">

                                <label htmlFor="studentNumber">
                                    <i className="fa-solid fa-folder" />
                                    <span>STUDENT NUMBER</span>
                                </label>

                                <input
                                    id="studentNumber"
                                    name="studentNumber"
                                    type="text"
                                    value={formData.studentNumber}
                                    placeholder="Enter your student number"
                                    autoComplete="off"
                                    onChange={handleInputChange}
                                    required
                                />

                            </div>

                            {/* EMAIL */}

                            <div className="registration-field">

                                <label htmlFor="email">
                                    <i className="fa-solid fa-envelope" />
                                    <span>EMAIL ACCOUNT</span>
                                </label>

                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    value={formData.email}
                                    placeholder="Enter your email address"
                                    autoComplete="email"
                                    onChange={handleInputChange}
                                    required
                                />

                            </div>

                            {/* PROGRAM / COURSE */}

                            <div className="registration-field custom-dropdown-field">

                                <label htmlFor="programSearch">
                                    <i className="fa-solid fa-book-open" />
                                    <span>PROGRAM / COURSE</span>
                                </label>

                                <div className="custom-dropdown">

                                    <div className="custom-dropdown-control">

                                        <input
                                            id="programSearch"
                                            className="program-search-input"
                                            type="text"
                                            value={programSearch}
                                            placeholder="Select or type your program / course"
                                            autoComplete="off"
                                            onChange={handleProgramSearch}
                                            onFocus={() => {
                                                setProgramDropdownOpen(true);
                                                setYearDropdownOpen(false);
                                                setDepartmentDropdownOpen(false);
                                            }}
                                        />

                                        <button
                                            className="custom-dropdown-arrow"
                                            type="button"
                                            aria-label="Show program courses"
                                            aria-expanded={programDropdownOpen}
                                            onClick={toggleProgramDropdown}
                                        >
                                            <i
                                                className={
                                                    programDropdownOpen
                                                        ? "fa-solid fa-chevron-up"
                                                        : "fa-solid fa-chevron-down"
                                                }
                                            />
                                        </button>

                                    </div>

                                    {programDropdownOpen && (
                                        <div className="custom-dropdown-menu program-dropdown-menu">

                                            {filteredPrograms.length > 0 ? (
                                                filteredPrograms.map(
                                                    (program) => (
                                                        <button
                                                            key={program}
                                                            type="button"
                                                            className={
                                                                formData.program === program
                                                                    ? "custom-dropdown-option selected"
                                                                    : "custom-dropdown-option"
                                                            }
                                                            onClick={() =>
                                                                selectProgram(program)
                                                            }
                                                        >
                                                            {program}
                                                        </button>
                                                    )
                                                )
                                            ) : (
                                                <div className="custom-dropdown-empty">
                                                    No matching program/course found.
                                                </div>
                                            )}

                                        </div>
                                    )}

                                </div>

                            </div>

                            {/* YEAR LEVEL */}

                            <div className="registration-field custom-dropdown-field">

                                <label>
                                    <i className="fa-solid fa-graduation-cap" />
                                    <span>YEAR LEVEL</span>
                                </label>

                                <div className="custom-dropdown">

                                    <button
                                        className={
                                            formData.yearLevel
                                                ? "custom-dropdown-control custom-dropdown-selector has-value"
                                                : "custom-dropdown-control custom-dropdown-selector"
                                        }
                                        type="button"
                                        aria-label="Select year level"
                                        aria-expanded={yearDropdownOpen}
                                        onClick={toggleYearDropdown}
                                    >

                                        <span>
                                            {formData.yearLevel ||
                                                "Select your year level"}
                                        </span>

                                        <i
                                            className={
                                                yearDropdownOpen
                                                    ? "fa-solid fa-chevron-up"
                                                    : "fa-solid fa-chevron-down"
                                            }
                                        />

                                    </button>

                                    {yearDropdownOpen && (
                                        <div className="custom-dropdown-menu">

                                            {yearLevelOptions.map(
                                                (yearLevel) => (
                                                    <button
                                                        key={yearLevel}
                                                        type="button"
                                                        className={
                                                            formData.yearLevel === yearLevel
                                                                ? "custom-dropdown-option selected"
                                                                : "custom-dropdown-option"
                                                        }
                                                        onClick={() =>
                                                            selectYearLevel(yearLevel)
                                                        }
                                                    >
                                                        {yearLevel}
                                                    </button>
                                                )
                                            )}

                                        </div>
                                    )}

                                </div>

                            </div>

                            {/* DEPARTMENT */}

                            <div className="registration-field custom-dropdown-field">

                                <label>
                                    <i className="fa-solid fa-building-columns" />
                                    <span>DEPARTMENT</span>
                                </label>

                                <div className="custom-dropdown">

                                    <button
                                        className={
                                            formData.department
                                                ? "custom-dropdown-control custom-dropdown-selector has-value"
                                                : "custom-dropdown-control custom-dropdown-selector"
                                        }
                                        type="button"
                                        aria-label="Select department"
                                        aria-expanded={departmentDropdownOpen}
                                        onClick={toggleDepartmentDropdown}
                                    >

                                        <span>
                                            {formData.department ||
                                                "Select your department"}
                                        </span>

                                        <i
                                            className={
                                                departmentDropdownOpen
                                                    ? "fa-solid fa-chevron-up"
                                                    : "fa-solid fa-chevron-down"
                                            }
                                        />

                                    </button>

                                    {departmentDropdownOpen && (
                                        <div className="custom-dropdown-menu">

                                            {departmentOptions.map(
                                                (department) => (
                                                    <button
                                                        key={department}
                                                        type="button"
                                                        className={
                                                            formData.department === department
                                                                ? "custom-dropdown-option selected"
                                                                : "custom-dropdown-option"
                                                        }
                                                        onClick={() =>
                                                            selectDepartment(department)
                                                        }
                                                    >
                                                        {department}
                                                    </button>
                                                )
                                            )}

                                        </div>
                                    )}

                                </div>

                            </div>

                            {/* ACTIONS */}

                            <div className="registration-actions">

                                <button
                                    className={
                                        privacyAccepted
                                            ? "registration-privacy-button accepted"
                                            : "registration-privacy-button"
                                    }
                                    type="button"
                                    onClick={handlePrivacy}
                                >
                                    {privacyAccepted
                                        ? "View Data Privacy Notice"
                                        : "View Data Privacy Notice"}
                                </button>

                                <button
                                    className="registration-enroll-button"
                                    type="submit"
                                >
                                    <span>
                                        Enroll your fingerprint
                                    </span>

                                    <i className="fa-solid fa-arrow-right" />
                                </button>

                            </div>

                        </form>

                    </section>

                    <div className="registration-bottom-space" />

                </main>

            </div>

            {/* DATA PRIVACY CONSENT */}

            {privacyOpen && (
                <div
                    className="privacy-consent-overlay"
                    onMouseDown={handlePrivacyOverlayClick}
                >

                    <div
                        className="privacy-consent-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="privacyConsentTitle"
                        onMouseDown={(event) =>
                            event.stopPropagation()
                        }
                    >

                        <button
                            className="privacy-consent-x"
                            type="button"
                            aria-label="Close data privacy notice"
                            onClick={closePrivacy}
                        >
                            <i className="fa-solid fa-xmark" />
                        </button>

                        <h2 id="privacyConsentTitle">
                            DATA PRIVACY CONSENT
                        </h2>

                        <div className="privacy-consent-content">

                            <p>
                                In compliance with Republic Act No. 10173,
                                or the Data Privacy Act of 2012, this kiosk
                                collects and processes personal information
                                for the operation of the school's event
                                registration and attendance monitoring system.
                            </p>

                            <p>
                                By registering through this kiosk, you consent
                                to the collection, processing, and secure
                                storage of information such as your name,
                                student number, email address, program/course,
                                year level, department, and registered
                                fingerprint data. These will be used only for
                                authorized school purposes, including
                                participant registration, event eligibility
                                verification, attendance monitoring,
                                certificate processing, and related event
                                management functions.
                            </p>

                            <p>
                                Your personal and biometric information will
                                be handled with appropriate security measures
                                and will only be accessed by authorized
                                personnel. Your information will not be
                                disclosed to unauthorized third parties unless
                                required by law or permitted under applicable
                                data privacy regulations.
                            </p>

                            <p>
                                By selecting “I Agree”, you acknowledge that
                                you have read and understood this notice and
                                voluntarily consent to the processing of your
                                information for the purposes stated above.
                            </p>

                        </div>

                        <div className="privacy-consent-actions">

                            <button
                                className="privacy-consent-close-button"
                                type="button"
                                onClick={closePrivacy}
                            >
                                Close
                            </button>

                            <button
                                className="privacy-consent-agree-button"
                                type="button"
                                onClick={acceptPrivacy}
                            >
                                I Agree
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </div>
    );
}

export default Registration;