/**
 * Data Privacy Act (RA 10173) consent dialog shown during kiosk registration.
 */
export default function PrivacyConsentModal({
    isOpen,
    onDecline,
    onAccept,
}) {
    if (!isOpen) return null;

    return (
        <div className="privacy-consent-overlay">
            <div
                className="privacy-consent-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="privacyConsentTitle"
            >
                <h2 id="privacyConsentTitle">DATA PRIVACY CONSENT</h2>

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
                        By selecting “Accept”, you acknowledge that
                        you have read and understood this notice and
                        voluntarily consent to the processing of your
                        information for the purposes stated above.
                    </p>
                </div>

                <div className="privacy-consent-actions">
                    <button
                        className="privacy-consent-close-button"
                        type="button"
                        onClick={onDecline}
                    >
                        Decline
                    </button>
                    <button
                        className="privacy-consent-agree-button"
                        type="button"
                        onClick={onAccept}
                    >
                        Accept
                    </button>
                </div>
            </div>
        </div>
    );
}
