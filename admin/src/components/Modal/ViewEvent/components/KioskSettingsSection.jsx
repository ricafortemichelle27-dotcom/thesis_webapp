import ImagePreview from "./ImagePreview.jsx";
import SpeakerModal from "./SpeakerModal.jsx";

/** Kiosk showcase content editor: event info, event picture, speakers, theme, and photobooth schedule. */
function KioskSettingsSection({
    isSaving,
    kioskThemeMode,
    setKioskThemeMode,
    eventLogo,
    setEventLogo,
    backgroundDisplayPhoto,
    setBackgroundDisplayPhoto,
    eventDescription,
    setEventDescription,
    eventSpeakers,
    openSpeakerEditor,
    handleRemoveSpeaker,
    moveSpeaker,
    photoboothAvailable,
    setPhotoboothAvailable,
    photoboothStart,
    setPhotoboothStart,
    photoboothEnd,
    setPhotoboothEnd,
    speakerModalProps,
    saveMessage,
    saveSucceeded,
    onSave,
}) {
    return (
        <section className="view-event-section kiosk-settings-section">
            <div className="view-event-section-heading">
                <h2>Event Showcase & Kiosk Content</h2>
                <p>
                    Add the event information, event picture, and speaker details shown on
                    the kiosk.
                </p>
            </div>

            <fieldset className="kiosk-settings-card" disabled={isSaving}>
                <div className="kiosk-settings-group">
                    <div className="kiosk-settings-title">
                        <span>Event Information</span>
                        <small>
                            Enter the overview and details that will be displayed on the
                            kiosk event page.
                        </small>
                    </div>

                    <textarea
                        className="kiosk-event-description"
                        value={eventDescription}
                        onChange={(e) => setEventDescription(e.target.value)}
                        placeholder="Enter the event overview and details displayed on the kiosk..."
                        rows={5}
                    />
                </div>

                <div className="kiosk-settings-group">
                    <div className="kiosk-settings-title">
                        <span>Event Picture & Logo</span>
                        <small>
                            Upload the main picture for the event showcase and an optional
                            event logo.
                        </small>
                    </div>

                    <div className="kiosk-logo-upload">
                        <div className="kiosk-upload-grid">
                            <label className="kiosk-upload-field">
                                <span>Event Picture (Cover / Banner Photo)</span>
                                <small>
                                    Main picture displayed on the kiosk event showcase and
                                    pictures pages.
                                </small>

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) =>
                                        setBackgroundDisplayPhoto(
                                            e.target.files?.[0] || null
                                        )
                                    }
                                />

                                <ImagePreview
                                    value={backgroundDisplayPhoto}
                                    label="Event picture preview"
                                />
                                {backgroundDisplayPhoto && (
                                    <small className="kiosk-file-name">
                                        {backgroundDisplayPhoto.name || "Saved event picture"}
                                    </small>
                                )}
                            </label>

                            <label className="kiosk-upload-field">
                                <span>Event Logo (Optional)</span>
                                <small>
                                    Optional logo shown alongside the event picture.
                                </small>

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) =>
                                        setEventLogo(e.target.files?.[0] || null)
                                    }
                                />

                                <ImagePreview value={eventLogo} label="Event logo preview" />
                                {eventLogo && (
                                    <small className="kiosk-file-name">
                                        {eventLogo.name || "Saved event logo"}
                                    </small>
                                )}
                            </label>
                        </div>
                    </div>
                </div>

                <div className="kiosk-settings-group">
                    <div className="kiosk-settings-title">
                        <span>Event Speakers</span>
                        <small>
                            Add each speaker&apos;s name, photo, and bio/information shown on
                            the kiosk.
                        </small>
                    </div>

                    {eventSpeakers.length > 0 && (
                        <div className="kiosk-speakers-list">
                            {eventSpeakers.map((speaker, index) => (
                                <div className="kiosk-speaker-card" key={speaker.id}>
                                    <ImagePreview
                                        value={speaker.photo}
                                        label={speaker.name || "Speaker photo"}
                                    />
                                    <div className="kiosk-speaker-card-body">
                                        <div className="kiosk-speaker-card-header">
                                            <strong>
                                                {speaker.name || `Speaker ${index + 1}`}
                                            </strong>

                                            <button
                                                type="button"
                                                className="kiosk-remove-speaker-btn"
                                                onClick={() => openSpeakerEditor(speaker)}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                className="kiosk-remove-speaker-btn"
                                                onClick={() => handleRemoveSpeaker(speaker.id)}
                                            >
                                                Remove
                                            </button>
                                        </div>

                                        <div className="kiosk-speaker-order">
                                            <button
                                                type="button"
                                                disabled={index === 0 || isSaving}
                                                onClick={() => moveSpeaker(index, -1)}
                                            >
                                                Move up
                                            </button>
                                            <button
                                                type="button"
                                                disabled={
                                                    index === eventSpeakers.length - 1 ||
                                                    isSaving
                                                }
                                                onClick={() => moveSpeaker(index, 1)}
                                            >
                                                Move down
                                            </button>
                                        </div>
                                        {speaker.photo && (
                                            <small className="kiosk-file-name">
                                                {speaker.photo.name || "Saved speaker photo"}
                                            </small>
                                        )}

                                        <p>
                                            {speaker.description ||
                                                "Speaker information not yet added."}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <button
                        type="button"
                        className="kiosk-add-speaker-btn"
                        onClick={() => openSpeakerEditor()}
                        disabled={eventSpeakers.length >= 20}
                    >
                        + Add Event Speaker
                    </button>
                </div>

                <div className="kiosk-settings-group">
                    <div className="kiosk-settings-title">
                        <span>Event Page Theme</span>
                        <small>
                            Choose whether the event page will retain the WIS theme or use a
                            customized event theme.
                        </small>
                    </div>

                    <div className="kiosk-theme-options">
                        <label className="kiosk-theme-option">
                            <input
                                type="radio"
                                name="kioskThemeMode"
                                value="wis"
                                checked={kioskThemeMode === "wis"}
                                onChange={() => setKioskThemeMode("wis")}
                            />
                            <span>
                                <strong>Retain WIS Theme</strong>
                                <small>Use the existing WIS theme for this event.</small>
                            </span>
                        </label>

                        <label className="kiosk-theme-option">
                            <input
                                type="radio"
                                name="kioskThemeMode"
                                value="custom"
                                checked={kioskThemeMode === "custom"}
                                onChange={() => setKioskThemeMode("custom")}
                            />
                            <span>
                                <strong>Customize Event Theme</strong>
                                <small>
                                    Highlight your uploaded event picture as the theme.
                                </small>
                            </span>
                        </label>
                    </div>
                </div>

                <div className="kiosk-settings-group">
                    <div className="kiosk-settings-title">
                        <span>Photobooth Availability</span>
                        <small>
                            This controls the photobooth schedule for this event only.
                        </small>
                    </div>

                    <label className="kiosk-availability">
                        <input
                            type="checkbox"
                            checked={photoboothAvailable}
                            onChange={(e) => setPhotoboothAvailable(e.target.checked)}
                        />{" "}
                        Photobooth available
                    </label>
                    <div className="kiosk-time-grid">
                        <label>
                            <span>Available From</span>
                            <input
                                type="time"
                                disabled={!photoboothAvailable}
                                value={photoboothStart}
                                onChange={(e) => setPhotoboothStart(e.target.value)}
                            />
                        </label>

                        <label>
                            <span>Available Until</span>
                            <input
                                type="time"
                                disabled={!photoboothAvailable}
                                value={photoboothEnd}
                                onChange={(e) => setPhotoboothEnd(e.target.value)}
                            />
                        </label>
                    </div>
                </div>

                <SpeakerModal {...speakerModalProps} />

                {saveMessage && (
                    <p
                        className={`kiosk-settings-message ${saveSucceeded ? "success" : "error"}`}
                    >
                        {saveMessage}
                    </p>
                )}

                <div className="kiosk-settings-actions">
                    <button
                        type="button"
                        className="kiosk-save-btn"
                        onClick={onSave}
                        disabled={isSaving}
                    >
                        {isSaving ? "Saving..." : "Save Event Showcase"}
                    </button>
                </div>
            </fieldset>
        </section>
    );
}

export default KioskSettingsSection;
