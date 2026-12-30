import ImagePreview from "./ImagePreview.jsx";

/** Sub-modal for creating or editing a single event speaker entry. */
function SpeakerModal({
    isOpen,
    editingSpeakerId,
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
                                ? "Add Event Speaker"
                                : "Edit Event Speaker"}
                        </h3>
                        <p>Add the speaker photo and description.</p>
                    </div>

                    <button
                        type="button"
                        className="kiosk-speaker-modal-close"
                        onClick={onClose}
                        aria-label="Close speaker modal"
                    >
                        ×
                    </button>
                </div>

                <div className="kiosk-speaker-modal-body">
                    <label className="kiosk-upload-field">
                        <span>Speaker Name</span>
                        <input
                            type="text"
                            placeholder="Enter speaker full name..."
                            value={speakerName}
                            maxLength={200}
                            onChange={(e) => onSpeakerNameChange(e.target.value)}
                        />
                    </label>

                    <label className="kiosk-upload-field">
                        <span>Speaker Photo</span>
                        <ImagePreview value={speakerPhoto} label="Speaker photo preview" />
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) =>
                                onSpeakerPhotoChange(e.target.files?.[0] || null)
                            }
                        />
                    </label>

                    <label className="kiosk-upload-field">
                        <span>Speaker Information</span>
                        <textarea
                            value={speakerDescription}
                            onChange={(e) => onSpeakerDescriptionChange(e.target.value)}
                            placeholder="Enter speaker title, organization, topic, or bio..."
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
