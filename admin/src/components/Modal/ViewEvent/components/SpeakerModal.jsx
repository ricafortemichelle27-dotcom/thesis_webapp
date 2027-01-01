import ImagePreview from "./ImagePreview.jsx";

/** Sub-modal for creating or editing a single event guest or speaker entry. */
function SpeakerModal({
    isOpen,
    editingSpeakerId,
    guestSectionLabel = "",
    speakerName,
    speakerPhoto,
    speakerDescription,
    onSpeakerNameChange,
    onSpeakerPhotoChange,
    onSpeakerDescriptionChange,
    onClose,
    onDone,
}) {
    if (!isOpen) {
        return null;
    }

    const sectionTitle = guestSectionLabel.trim() || "Guest / Speaker";

    return (
        <div className="kiosk-speaker-modal-backdrop">
            <div
                className="kiosk-speaker-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="speaker-modal-title"
            >
                <div className="kiosk-speaker-modal-header">
                    <div>
                        <h3 id="speaker-modal-title">
                            {editingSpeakerId === null
                                ? `Add ${sectionTitle}`
                                : `Edit ${sectionTitle}`}
                        </h3>
                        <p>Add the guest&apos;s name, photo, and description.</p>
                    </div>

                    <button
                        type="button"
                        className="kiosk-speaker-modal-close"
                        onClick={onClose}
                        aria-label="Close modal"
                    >
                        ×
                    </button>
                </div>

                <div className="kiosk-speaker-modal-body">
                    <label className="kiosk-upload-field">
                        <span>Name</span>
                        <input
                            type="text"
                            placeholder="Enter full name..."
                            value={speakerName}
                            maxLength={200}
                            onChange={(e) => onSpeakerNameChange(e.target.value)}
                        />
                    </label>

                    <label className="kiosk-upload-field">
                        <span>Photo</span>
                        <ImagePreview value={speakerPhoto} label="Guest photo preview" />
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) =>
                                onSpeakerPhotoChange(e.target.files?.[0] || null)
                            }
                        />
                    </label>

                    <label className="kiosk-upload-field">
                        <span>Information</span>
                        <textarea
                            value={speakerDescription}
                            onChange={(e) => onSpeakerDescriptionChange(e.target.value)}
                            placeholder="Enter title, role, organization, topic, or bio..."
                            rows={5}
                        />
                    </label>
                </div>

                <div className="kiosk-speaker-modal-actions">
                    <button
                        type="button"
                        className="kiosk-speaker-cancel-btn"
                        onClick={onClose}
                    >
                        Cancel
                    </button>

                    <button type="button" className="kiosk-save-btn" onClick={onDone}>
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}

export default SpeakerModal;
