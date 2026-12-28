/** Fetch the latest approved event details from the backend when online, falling back to cache offline. */
export async function ensureCachedEvent(database, eventId) {
    const existing = await database.getEvent(eventId);
    const backendOrigin = (process.env.KIOSK_BACKEND_ORIGIN || 'http://localhost:5000').replace(
        /\/$/,
        '',
    );
    try {
        const response = await fetch(`${backendOrigin}/api/kiosk/events/${eventId}`, {
            signal: AbortSignal.timeout(existing ? 3000 : 10000),
        });
        if (response.status === 404 || response.status === 400) {
            const error = new Error(
                'Approved event details could not be loaded for attendance verification.',
            );
            error.notApproved = true;
            throw error;
        }
        if (response.ok) {
            const payload = await response.json();
            const remoteEvent = payload?.event;
            if (!remoteEvent) {
                if (existing) return existing;
                const error = new Error('Approved event details were empty.');
                error.notApproved = true;
                throw error;
            }
            await database.applySnapshot({
                events: [
                    {
                        ...remoteEvent,
                        status: remoteEvent.status || 'approved',
                        kiosk_theme_mode:
                            String(remoteEvent.kiosk_theme_mode || '').toLowerCase() === 'custom'
                                ? 'custom'
                                : 'wis',
                        eligibility: Array.isArray(remoteEvent.eligibility) ? remoteEvent.eligibility : [],
                        speakers: Array.isArray(remoteEvent.speakers) ? remoteEvent.speakers : [],
                    },
                ],
                cursor: new Date().toISOString(),
            });
            return database.getEvent(eventId);
        }
        if (existing) return existing;
        throw new Error('Approved event details could not be loaded for attendance verification.');
    } catch (error) {
        if (error?.notApproved) throw error;
        if (existing) return existing;
        throw error instanceof Error &&
            error.message === 'Approved event details could not be loaded for attendance verification.'
            ? error
            : new Error('Approved event details could not be loaded for attendance verification.');
    }
}
