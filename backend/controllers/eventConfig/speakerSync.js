/** Synchronize event speaker rows (delete removed, update existing, insert new) inside a transaction. */
export async function syncEventSpeakers(connection, eventId, normalizedSpeakers) {
    const retained = normalizedSpeakers
        .filter((speaker) => speaker.id != null)
        .map((speaker) => speaker.id);

    await connection.query(
        `DELETE FROM event_speakers WHERE event_id = ?${retained.length ? " AND id NOT IN (?)" : ""}`,
        retained.length ? [eventId, retained] : [eventId]
    );

    for (const speaker of normalizedSpeakers) {
        const values = [
            speaker.name || null,
            speaker.photo,
            speaker.description || null,
            speaker.order,
        ];
        if (speaker.id != null) {
            await connection.query(
                `UPDATE event_speakers SET speaker_name = ?, speaker_photo = ?, speaker_description = ?,
                    speaker_order = ? WHERE event_id = ? AND id = ?`,
                [...values, eventId, speaker.id]
            );
        } else {
            await connection.query(
                `INSERT INTO event_speakers (speaker_name, speaker_photo, speaker_description, speaker_order, event_id)
                    VALUES (?, ?, ?, ?, ?)`,
                [...values, eventId]
            );
        }
    }
}
