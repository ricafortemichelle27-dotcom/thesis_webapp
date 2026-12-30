import express from 'express';
import db from '../config/db.js';
import { getEventById } from '../models/eventModel.js';
import { isAlwaysOpenTestEvent } from '../utils/testingEvent.js';
import { cacheJsonResponse } from '../utils/responseCache.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

function getCurrentCalendarDate() {
    const options = {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    };
    if (process.env.APP_TIMEZONE) {
        options.timeZone = process.env.APP_TIMEZONE;
    }
    return new Intl.DateTimeFormat('en-CA', options).format(new Date());
}

router.get('/events', cacheJsonResponse({ ttlMs: 30_000, topics: ['events'] }), async (req, res) => {
    try {
        const today = getCurrentCalendarDate();
        const [events] = await db.query(`SELECT id, event_name, DATE_FORMAT(event_date, '%Y-%m-%d') AS event_date,
            time_start, time_end, location, event_description, event_logo, background_display_photo,
            photobooth_start, photobooth_end, status, kiosk_theme_mode FROM events WHERE status = 'approved' AND (event_date >= ? OR event_name LIKE '[TEST]%') ORDER BY event_date DESC, time_start, id`, [today]);
        const formattedEvents = events.map((event) =>
            isAlwaysOpenTestEvent(event) ? { ...event, event_date: today } : event,
        );
        res.json({ events: formattedEvents });
    } catch (error) {
        console.error('Kiosk event list error:', error);
        res.status(500).json({ message: 'Unable to retrieve approved events.' });
    }
});

router.get('/events/:id', cacheJsonResponse({ ttlMs: 30_000, topics: ['events'] }), async (req, res) => {
    if (!/^[1-9]\d*$/.test(req.params.id)) return res.status(400).json({ message: 'Invalid event ID.' });
    try {
        const event = await getEventById(req.params.id);
        const today = getCurrentCalendarDate();
        const isTestEvent = isAlwaysOpenTestEvent(event);
        if (!event || event.status !== 'approved' || (!isTestEvent && event.event_date < today)) {
            return res.status(404).json({ message: 'Approved event not found.' });
        }
        // Keep admin information and approval/certificate documents out of the kiosk response.
        const fields = ['id', 'event_name', 'event_date', 'time_start', 'time_end', 'location',
            'event_description', 'kiosk_theme_mode', 'event_logo', 'background_display_photo',
            'photobooth_start', 'photobooth_end', 'speakers', 'eligibility'];
        const responseEvent = Object.fromEntries(fields.map((field) => [field, event[field]]));
        if (isTestEvent) {
            responseEvent.event_date = today;
        }
        res.json({ event: responseEvent });
    } catch (error) {
        console.error('Kiosk event error:', error);
        res.status(500).json({ message: 'Unable to retrieve event configuration.' });
    }
});

export default router;
