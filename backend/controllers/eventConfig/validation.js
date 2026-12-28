export const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

/** Validate and normalize an optional 24-hour photobooth time string (`HH:MM` -> `HH:MM:00`). */
export const normalizeTime = (value) => {
    if (value === "" || value == null) return null;
    if (
        typeof value !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)
    ) {
        throw badRequest("Photobooth times must be valid 24-hour times.");
    }
    return value.length === 5 ? `${value}:00` : value;
};

/** Parse, validate, and normalize speaker JSON entries against existing records and uploaded photos. */
export function normalizeSpeakersPayload(rawSpeakers, existingSpeakers, uploadedPhotos) {
    let speakers;
    try {
        speakers = JSON.parse(rawSpeakers);
    } catch {
        throw badRequest("Speakers must be valid JSON.");
    }

    if (!Array.isArray(speakers) || speakers.length > 20) {
        throw badRequest("Provide no more than 20 speakers.");
    }

    const usedPhotos = new Set();
    const existing = new Map(existingSpeakers.map((speaker) => [Number(speaker.id), speaker]));
    const usedIds = new Set();

    const normalized = speakers.map((speaker, index) => {
        if (!speaker || typeof speaker !== "object") throw badRequest("Invalid speaker.");
        const id = speaker.id == null ? null : Number(speaker.id);
        if (id !== null && (!existing.has(id) || usedIds.has(id))) {
            throw badRequest("Invalid or duplicate speaker ID.");
        }
        if (id !== null) usedIds.add(id);

        const name = typeof speaker.name === "string" ? speaker.name.trim() : "";
        const description =
            typeof speaker.description === "string" ? speaker.description.trim() : "";
        if (name.length > 200 || description.length > 10000) {
            throw badRequest("Speaker text is too long.");
        }

        if (speaker.photo_index != null) {
            if (
                !Number.isInteger(speaker.photo_index) ||
                !uploadedPhotos[speaker.photo_index] ||
                usedPhotos.has(speaker.photo_index)
            ) {
                throw badRequest("Invalid speaker photo reference.");
            }
            usedPhotos.add(speaker.photo_index);
        }

        return {
            id,
            name,
            description,
            order: index + 1,
            photo: existing.get(id)?.photo || null,
            photoIndex: speaker.photo_index,
        };
    });

    if (usedPhotos.size !== uploadedPhotos.length) {
        throw badRequest("A speaker photo has no matching speaker.");
    }

    return normalized;
}
