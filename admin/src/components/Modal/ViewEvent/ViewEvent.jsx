import { useState } from "react";
import EligibilitySection from "./components/EligibilitySection.jsx";
import EventDocumentsSection from "./components/EventDocumentsSection.jsx";
import EventInfoSection from "./components/EventInfoSection.jsx";
import KioskSettingsSection from "./components/KioskSettingsSection.jsx";
import "./ViewEvent.css";

function ViewEventModal({
    isOpen,
    event,
    onClose,
    isEventAdmin = false,
    onSaveKioskSettings,
}) {
    const [photoboothAvailable, setPhotoboothAvailable] = useState(
        Boolean(event?.photobooth_start && event?.photobooth_end)
    );
    const [speakerName, setSpeakerName] = useState("");
    const [editingSpeakerId, setEditingSpeakerId] = useState(null);
    const [saveSucceeded, setSaveSucceeded] = useState(false);
    const [photoboothStart, setPhotoboothStart] = useState(
        (event?.photobooth_start || "").slice(0, 5)
    );
    const [photoboothEnd, setPhotoboothEnd] = useState(
        (event?.photobooth_end || "").slice(0, 5)
    );
    const [kioskThemeMode, setKioskThemeMode] = useState(
        event?.kiosk_theme_mode || "wis"
    );
    const [backgroundDisplayPhoto, setBackgroundDisplayPhoto] = useState(
        event?.background_display_photo || null
    );
    const [eventLogo, setEventLogo] = useState(event?.event_logo || null);
    const [eventDescription, setEventDescription] = useState(
        event?.event_description || ""
    );
    const [eventSpeakers, setEventSpeakers] = useState(event?.speakers || []);
    const [isSpeakerModalOpen, setIsSpeakerModalOpen] = useState(false);
    const [speakerPhoto, setSpeakerPhoto] = useState(null);
    const [speakerDescription, setSpeakerDescription] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState("");

    if (!isOpen || !event) {
        return null;
    }

    const handleSaveKioskSettings = async () => {
        setSaveSucceeded(false);
        if (photoboothAvailable && (!photoboothStart || !photoboothEnd)) {
            setSaveMessage("Please enter both the start and end time.");
            return;
        }

        if (photoboothAvailable && photoboothStart >= photoboothEnd) {
            setSaveMessage("The photobooth end time must be later than the start time.");
            return;
        }

        try {
            setIsSaving(true);
            setSaveMessage("");

            if (!onSaveKioskSettings) throw new Error("Event saving is unavailable.");
            const form = new FormData();
            form.append("event_description", eventDescription);
            form.append("kiosk_theme_mode", kioskThemeMode);
            form.append("photobooth_start", photoboothAvailable ? photoboothStart : "");
            form.append("photobooth_end", photoboothAvailable ? photoboothEnd : "");
            if (eventLogo instanceof File) form.append("event_logo", eventLogo);
            if (backgroundDisplayPhoto instanceof File) {
                form.append("background_display_photo", backgroundDisplayPhoto);
            }

            let photoIndex = 0;
            const speakers = eventSpeakers.map((speaker) => {
                const entry = {
                    id: speaker.isNew ? null : speaker.id,
                    name: speaker.name || "",
                    description: speaker.description || "",
                };
                if (speaker.photo instanceof File) {
                    entry.photo_index = photoIndex++;
                    form.append("speaker_photos", speaker.photo);
                }
                return entry;
            });
            form.append("speakers", JSON.stringify(speakers));
            await onSaveKioskSettings(event.id, form);
            setSaveSucceeded(true);
        } catch (error) {
            setSaveMessage(error.message || "Failed to save event configuration.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDoneSpeaker = () => {
        if (!speakerName.trim() && !speakerPhoto && !speakerDescription.trim()) {
            return;
        }

        const details = {
            name: speakerName.trim(),
            photo: speakerPhoto,
            description: speakerDescription.trim(),
        };
        setEventSpeakers((currentSpeakers) =>
            editingSpeakerId !== null
                ? currentSpeakers.map((speaker) =>
                      speaker.id === editingSpeakerId ? { ...speaker, ...details } : speaker
                  )
                : [...currentSpeakers, { id: crypto.randomUUID(), isNew: true, ...details }]
        );
        setEditingSpeakerId(null);
        setSpeakerName("");
        setSpeakerPhoto(null);
        setSpeakerDescription("");
        setIsSpeakerModalOpen(false);
    };

    const openSpeakerEditor = (speaker = null) => {
        setEditingSpeakerId(speaker?.id ?? null);
        setSpeakerName(speaker?.name || "");
        setSpeakerPhoto(speaker?.photo || null);
        setSpeakerDescription(speaker?.description || "");
        setIsSpeakerModalOpen(true);
    };

    const moveSpeaker = (index, direction) => {
        setEventSpeakers((current) => {
            const next = [...current];
            [next[index], next[index + direction]] = [next[index + direction], next[index]];
            return next;
        });
    };

    const handleRemoveSpeaker = (speakerId) => {
        setEventSpeakers((currentSpeakers) =>
            currentSpeakers.filter((speaker) => speaker.id !== speakerId)
        );
    };

    const eligibility = Array.isArray(event.eligibility) ? event.eligibility : [];
    const isApproved = String(event.status || "").toLowerCase() === "approved";

    return (
        <div
            className="view-event-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="view-event-title"
        >
            <div className="view-event-modal">
                <header className="view-event-modal-header">
                    <div>
                        <span className="view-event-modal-label">Event Details</span>

                        <h1 id="view-event-title">
                            {event.name || event.event_name || "Untitled Event"}
                        </h1>

                        {event.status && (
                            <span className={`view-event-status-badge ${event.status}`}>
                                {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                            </span>
                        )}

                        {!isEventAdmin && (
                            <p className="view-event-admin-name">
                                Event Admin:{" "}
                                <strong>
                                    {event.admin || event.event_admin_name || "Not specified"}
                                </strong>
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        className="view-event-close-btn"
                        onClick={onClose}
                        aria-label="Close event details"
                    >
                        ×
                    </button>
                </header>

                <main className="view-event-modal-content">
                    <EventInfoSection event={event} />
                    <EligibilitySection event={event} eligibility={eligibility} />
                    <EventDocumentsSection event={event} />

                    {isEventAdmin && isApproved && (
                        <KioskSettingsSection
                            isSaving={isSaving}
                            kioskThemeMode={kioskThemeMode}
                            setKioskThemeMode={setKioskThemeMode}
                            eventLogo={eventLogo}
                            setEventLogo={setEventLogo}
                            backgroundDisplayPhoto={backgroundDisplayPhoto}
                            setBackgroundDisplayPhoto={setBackgroundDisplayPhoto}
                            eventDescription={eventDescription}
                            setEventDescription={setEventDescription}
                            eventSpeakers={eventSpeakers}
                            openSpeakerEditor={openSpeakerEditor}
                            handleRemoveSpeaker={handleRemoveSpeaker}
                            moveSpeaker={moveSpeaker}
                            photoboothAvailable={photoboothAvailable}
                            setPhotoboothAvailable={setPhotoboothAvailable}
                            photoboothStart={photoboothStart}
                            setPhotoboothStart={setPhotoboothStart}
                            photoboothEnd={photoboothEnd}
                            setPhotoboothEnd={setPhotoboothEnd}
                            speakerModalProps={{
                                isOpen: isSpeakerModalOpen,
                                editingSpeakerId,
                                speakerName,
                                speakerPhoto,
                                speakerDescription,
                                onSpeakerNameChange: setSpeakerName,
                                onSpeakerPhotoChange: setSpeakerPhoto,
                                onSpeakerDescriptionChange: setSpeakerDescription,
                                onClose: () => setIsSpeakerModalOpen(false),
                                onDone: handleDoneSpeaker,
                            }}
                            saveMessage={saveMessage}
                            saveSucceeded={saveSucceeded}
                            onSave={handleSaveKioskSettings}
                        />
                    )}

                    {isEventAdmin && !isApproved && (
                        <section className="view-event-section kiosk-settings-locked-section">
                            <div className="view-event-section-heading">
                                <h2>Event Showcase & Kiosk Content</h2>
                                <p>
                                    Editing is available only after System Admin approval.
                                </p>
                            </div>
                            <div className="kiosk-settings-locked-notice">
                                Once this event is approved by the System Admin, you can add
                                the event information, event picture, speakers, speaker
                                photos, and speaker details for the kiosk.
                            </div>
                        </section>
                    )}
                </main>

                <footer className="view-event-modal-footer">
                    <span>Event #{event.id || "—"}</span>

                    <button
                        type="button"
                        className="view-event-footer-close-btn"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </footer>
            </div>
        </div>
    );
}

export default ViewEventModal;
