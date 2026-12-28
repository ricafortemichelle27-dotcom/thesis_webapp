export const eventFields = [
    'event_name',
    'event_date',
    'time_start',
    'time_end',
    'location',
    'status',
    'event_description',
    'kiosk_theme_mode',
    'event_logo',
    'background_display_photo',
    'photobooth_start',
    'photobooth_end',
];

/** Return current UTC timestamp in ISO-8601 format. */
export const nowISO = () => new Date().toISOString();
