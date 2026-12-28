import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";

import PrivacyConsentModal from "./components/PrivacyConsentModal.jsx";
import { SelectorDropdownField } from "./components/RegistrationDropdownFields.jsx";
import RegistrationTextField from "./components/RegistrationTextField.jsx";
import { DEPARTMENT_OPTIONS } from "./data/registrationOptions.js";
import { useRegistrationForm } from "./hooks/useRegistrationForm.js";

import "./Registration.css";

/**
 * Kiosk student registration screen collecting structured student details,
 * cascading Department -> Major/Program selection, and RA 10173 privacy consent
 * before launching fingerprint enrollment.
 */
function Registration() {
    const form = useRegistrationForm();
    const rowAcademicOpen = form.departmentDropdownOpen || form.programDropdownOpen;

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
                            onClick={form.handleBack}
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
                                <div className="registration-westmead">WESTMEAD</div>
                                <div className="registration-international">
                                    INTERNATIONAL SCHOOL
                                </div>
                            </div>
                        </div>
                    </div>

                    <section className="registration-card">
                        <div className="registration-title-row">
                            <span className="registration-title-line" />
                            <h1>REGISTRATION</h1>
                            <span className="registration-title-line" />
                        </div>

                        <p className="registration-subtitle">
                            Please fill in your information below.
                        </p>

                        <form
                            ref={form.formRef}
                            className="registration-form"
                            onSubmit={form.handleSubmit}
                        >
                            {/* ROW 1: LAST NAME & FIRST NAME */}
                            <div className="registration-row">
                                <RegistrationTextField
                                    name="lastName"
                                    iconClass="fa-solid fa-user"
                                    label="LAST NAME"
                                    placeholder="Last name"
                                    autoComplete="family-name"
                                    value={form.formData.lastName}
                                    onChange={form.handleInputChange}
                                    required
                                />

                                <RegistrationTextField
                                    name="firstName"
                                    iconClass="fa-solid fa-user"
                                    label="FIRST NAME"
                                    placeholder="First name"
                                    autoComplete="given-name"
                                    value={form.formData.firstName}
                                    onChange={form.handleInputChange}
                                    required
                                />
                            </div>

                            {/* ROW 2: MIDDLE NAME & SUFFIX */}
                            <div className="registration-row">
                                <RegistrationTextField
                                    name="middleName"
                                    iconClass="fa-solid fa-id-card"
                                    label="MIDDLE NAME"
                                    placeholder="Middle name"
                                    autoComplete="additional-name"
                                    value={form.formData.middleName}
                                    onChange={form.handleInputChange}
                                />

                                <RegistrationTextField
                                    name="suffix"
                                    iconClass="fa-solid fa-tag"
                                    label="SUFFIX"
                                    optionalLabel="(optional)"
                                    placeholder="Jr., III"
                                    autoComplete="honorific-suffix"
                                    value={form.formData.suffix}
                                    onChange={form.handleInputChange}
                                />
                            </div>

                            {/* ROW 3: STUDENT ID & EMAIL ADDRESS */}
                            <div className="registration-row">
                                <RegistrationTextField
                                    name="studentNumber"
                                    iconClass="fa-solid fa-folder"
                                    label="STUDENT ID"
                                    placeholder="Enter student ID"
                                    value={form.formData.studentNumber}
                                    onChange={form.handleInputChange}
                                    required
                                />

                                <RegistrationTextField
                                    name="email"
                                    type="email"
                                    iconClass="fa-solid fa-envelope"
                                    label="EMAIL ADDRESS"
                                    placeholder="Enter email address"
                                    autoComplete="email"
                                    value={form.formData.email}
                                    onChange={form.handleInputChange}
                                    required
                                />
                            </div>

                            {/* ROW 4: DEPARTMENT FIRST, THEN MAJOR / PROGRAM */}
                            <div
                                className={`registration-row${
                                    rowAcademicOpen ? " has-open-dropdown" : ""
                                }`}
                            >
                                <SelectorDropdownField
                                    iconClass="fa-solid fa-building-columns"
                                    label="DEPARTMENT"
                                    placeholder="Select dept"
                                    ariaLabel="Select department"
                                    value={form.formData.department}
                                    options={DEPARTMENT_OPTIONS}
                                    isOpen={form.departmentDropdownOpen}
                                    onToggleOpen={form.toggleDepartmentDropdown}
                                    onSelect={form.selectDepartment}
                                />

                                <SelectorDropdownField
                                    iconClass="fa-solid fa-book-open"
                                    label="MAJOR / PROGRAM"
                                    placeholder={
                                        form.formData.department
                                            ? "Select major / program"
                                            : "Select department first"
                                    }
                                    ariaLabel="Select major or program"
                                    value={form.formData.program}
                                    options={form.availablePrograms}
                                    disabled={!form.formData.department}
                                    isOpen={form.programDropdownOpen}
                                    emptyMessage="No programs available for this department."
                                    menuAlign="right"
                                    onToggleOpen={form.toggleProgramDropdown}
                                    onSelect={form.selectProgram}
                                />
                            </div>

                            {/* ROW 5: YEAR LEVEL */}
                            <div
                                className={`registration-row-single${
                                    form.yearDropdownOpen ? " has-open-dropdown" : ""
                                }`}
                            >
                                <SelectorDropdownField
                                    iconClass="fa-solid fa-graduation-cap"
                                    label="YEAR LEVEL"
                                    placeholder="Select year level"
                                    ariaLabel="Select year level"
                                    value={form.formData.yearLevel}
                                    options={form.availableYearLevels}
                                    isOpen={form.yearDropdownOpen}
                                    onToggleOpen={form.toggleYearDropdown}
                                    onSelect={form.selectYearLevel}
                                />
                            </div>

                            <div className="registration-actions">
                                <button
                                    className="registration-enroll-button"
                                    type="submit"
                                >
                                    <span>Enroll your fingerprint</span>
                                    <i className="fa-solid fa-arrow-right" />
                                </button>
                            </div>
                        </form>
                    </section>

                    <div className="registration-bottom-space" />
                </main>
            </div>

            <PrivacyConsentModal
                isOpen={form.privacyOpen}
                onDecline={form.declinePrivacy}
                onAccept={form.acceptPrivacy}
            />
        </div>
    );
}

export default Registration;
