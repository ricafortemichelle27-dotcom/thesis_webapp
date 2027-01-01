import { useEffect, useState } from "react";
import { apiBaseUrl } from "../../../../utils/api.js";
import ImagePreview from "./ImagePreview.jsx";
import SpeakerModal from "./SpeakerModal.jsx";

/** Preview an uploaded video File/Blob via object URL or a saved backend/CDN video URL. */
function VideoPreview({ value }) {
    const [src, setSrc] = useState("");

    useEffect(() => {
        if (!value) {
            setSrc("");
            return undefined;
        }
        if (value instanceof Blob) {
            const objectUrl = URL.createObjectURL(value);
            setSrc(objectUrl);
            return () => URL.revokeObjectURL(objectUrl);
        }
        setSrc(
            /^https?:\/\//.test(value)
                ? value
                : `${apiBaseUrl}${value.startsWith("/") ? "" : "/uploads/"}${value}`
        );
        return undefined;
    }, [value]);

    if (!src) return null;
    return (
        <video className="kiosk-video-preview" src={src} controls muted playsInline />
    );
}

/** Kiosk showcase content editor: event info, cover/welcome media, speakers, and photobooth schedule. */
function KioskSettingsSection({
    isSaving,
    backgroundDisplayPhoto,
    setBackgroundDisplayPhoto,
    welcomeMediaType,
    setWelcomeMediaType,
    welcomeVideo,
    setWelcomeVideo,
    videoUploadProgress,
    welcomeSlideshowPhotos,
    onAddSlideshowPhotos,
    onRemoveSlideshowPhoto,
    eventDescription,
    setEventDescription,
    guestSectionLabel,
    setGuestSectionLabel,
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
    const trimmedGuestLabel = guestSectionLabel.trim();
    const activeGuestTitle = trimmedGuestLabel || "Guest Speakers";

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
                        <span>Event Cover &amp; Welcome Media</span>
                        <small>
                            Upload the cover photo and choose an optional welcome video or
                            photo slideshow to play on the kiosk event screen.
                        </small>
                    </div>

                    <div className="kiosk-logo-upload">
                        <div className="kiosk-upload-grid">
                            <label className="kiosk-upload-field">
                                <span>Event Picture (Cover Photo)</span>
                                <small>
                                    Main cover photo shown on the kiosk home shelf and as a
                                    fallback on the event welcome screen.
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

                            <div className="kiosk-upload-field">
                                <span>Welcome Media (Video or Slideshow)</span>
                                <small>
                                    Choose what greets attendees when they open this event.
                                    Fingerprint attendance stays active while media plays.
                                </small>

                                <div
                                    className="kiosk-welcome-mode-tabs"
                                    role="radiogroup"
                                    aria-label="Welcome media display mode"
                                >
                                    {[
                                        { value: "none", label: "Cover Photo Only" },
                                        { value: "video", label: "Video" },
                                        { value: "slideshow", label: "Photo Slideshow" },
                                    ].map((option) => (
                                        <label
                                            key={option.value}
                                            className={`kiosk-welcome-mode-pill ${welcomeMediaType === option.value ? "is-active" : ""}`}
                                        >
                                            <input
                                                type="radio"
                                                name="welcome_media_type"
                                                value={option.value}
                                                checked={welcomeMediaType === option.value}
                                                onChange={() =>
                                                    setWelcomeMediaType(option.value)
                                                }
                                            />
                                            <span>{option.label}</span>
                                        </label>
                                    ))}
                                </div>

                                {welcomeMediaType === "video" && (
                                    <div className="kiosk-welcome-panel">
                                        <small>
                                            MP4, WebM, or MOV up to 50 MB. Plays
                                            automatically on the kiosk welcome screen while
                                            attendance stays active.
                                        </small>
                                        <input
                                            type="file"
                                            accept="video/mp4,video/webm,video/quicktime"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) setWelcomeVideo(file);
                                                e.target.value = "";
                                            }}
                                        />
                                        {welcomeVideo && (
                                            <div className="kiosk-video-preview-wrap">
                                                <VideoPreview value={welcomeVideo} />
                                                <div className="kiosk-video-meta">
                                                    <small className="kiosk-file-name">
                                                        {welcomeVideo instanceof File
                                                            ? `${welcomeVideo.name} (${(welcomeVideo.size / (1024 * 1024)).toFixed(1)} MB)`
                                                            : "Saved welcome video"}
                                                    </small>
                                                    <button
                                                        type="button"
                                                        className="kiosk-remove-media-btn"
                                                        onClick={() => setWelcomeVideo(null)}
                                                    >
                                                        Remove video
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                        {videoUploadProgress !== null && (
                                            <div className="kiosk-upload-progress" role="status" aria-live="polite">
                                                <div className="kiosk-upload-progress-header">
                                                    <span>
                                                        {videoUploadProgress < 99
                                                            ? `Uploading video directly to cloud... ${videoUploadProgress}%`
                                                            : videoUploadProgress === 99
                                                              ? "Processing video on cloud... 99%"
                                                              : "Video uploaded! Saving event showcase..."}
                                                    </span>
                                                </div>
                                                <div className="kiosk-upload-progress-track">
                                                    <div
                                                        className="kiosk-upload-progress-fill"
                                                        style={{ width: `${videoUploadProgress}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {welcomeMediaType === "slideshow" && (
                                    <div className="kiosk-welcome-panel">
                                        <small>
                                            Upload up to 12 photos (JPEG, PNG, or WebP, max
                                            5 MB each). {welcomeSlideshowPhotos.length} / 12
                                            photos
                                        </small>
                                        <input
                                            type="file"
                                            multiple
                                            accept="image/jpeg,image/png,image/webp"
                                            disabled={welcomeSlideshowPhotos.length >= 12}
                                            onChange={(e) => {
                                                onAddSlideshowPhotos(e.target.files);
                                                e.target.value = "";
                                            }}
                                        />
                                        {welcomeSlideshowPhotos.length > 0 && (
                                            <div className="kiosk-slideshow-grid">
                                                {welcomeSlideshowPhotos.map((item, idx) => (
                                                    <div
                                                        className="kiosk-slideshow-item"
                                                        key={item.id}
                                                    >
                                                        <ImagePreview
                                                            value={item.file || item.url}
                                                            label={`Slideshow photo ${idx + 1}`}
                                                        />
                                                        <button
                                                            type="button"
                                                            className="kiosk-slideshow-remove"
                                                            aria-label={`Remove slideshow photo ${idx + 1}`}
                                                            onClick={() =>
                                                                onRemoveSlideshowPhoto(
                                                                    item.id
                                                                )
                                                            }
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {welcomeMediaType === "none" && (
                                    <p className="kiosk-welcome-none-note">
                                        The cover photo on the left will be used on the
                                        kiosk event welcome page.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="kiosk-settings-group">
                    <div className="kiosk-settings-title">
                        <span>Event Guests / Speakers</span>
                        <small>
                            Choose the section label shown on the kiosk (e.g., Guest
                            Speakers, Judges) and add each guest&apos;s name, photo, and
                            details.
                        </small>
                    </div>

                    <label className="kiosk-upload-field kiosk-guest-label-field">
                        <span>Guest Section Title</span>
                        <small>
                            Customize how this section is titled on the kiosk. Leave blank
                            to use &ldquo;Guest Speakers&rdquo;.
                        </small>
                        <input
                            type="text"
                            value={guestSectionLabel}
                            maxLength={100}
                            placeholder="e.g. Guest Speakers, Judges"
                            onChange={(e) => setGuestSectionLabel(e.target.value)}
                        />
                    </label>

                    {eventSpeakers.length > 0 && (
                        <div className="kiosk-speakers-list">
                            {eventSpeakers.map((speaker, index) => (
                                <div className="kiosk-speaker-card" key={speaker.id}>
                                    <ImagePreview
                                        value={speaker.photo}
                                        label={speaker.name || "Guest photo"}
                                    />
                                    <div className="kiosk-speaker-card-body">
                                        <div className="kiosk-speaker-card-header">
                                            <strong>
                                                {speaker.name || `${activeGuestTitle} #${index + 1}`}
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
                                                {speaker.photo.name || "Saved photo"}
                                            </small>
                                        )}

                                        <p>
                                            {speaker.description ||
                                                "Details not yet added."}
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
                        {trimmedGuestLabel
                            ? `+ Add to ${trimmedGuestLabel}`
                            : "+ Add Guest / Speaker"}
                    </button>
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
                        {isSaving
                            ? videoUploadProgress !== null && videoUploadProgress < 100
                                ? `Uploading Video (${videoUploadProgress}%)...`
                                : "Saving..."
                            : "Save Event Showcase"}
                    </button>
                </div>
            </fieldset>
        </section>
    );
}

export default KioskSettingsSection;
