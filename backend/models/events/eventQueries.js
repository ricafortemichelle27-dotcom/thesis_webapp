export const EVENT_BASE_SELECT = `
    SELECT
        e.id,
        e.event_name,
        e.is_seminar,
        e.event_admin_id,
        u.fullname AS event_admin_name,
        DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
        e.time_start,
        e.time_end,
        e.location,
        e.kiosk_theme_mode,
        e.event_logo,
        e.background_display_photo,
        e.welcome_media_type,
        e.welcome_video_url,
        e.welcome_slideshow_photos,
        e.guest_section_label,
        e.event_description,
        e.photobooth_start,
        e.photobooth_end,
        e.letter_of_approval,
        e.certificate_template,
        e.status,
        e.decline_reason,
        CASE
            WHEN CONCAT(e.event_date, ' ', e.time_end) < NOW()
                THEN 'finished'
            WHEN CONCAT(e.event_date, ' ', e.time_start) > NOW()
                THEN 'upcoming'
            ELSE 'ongoing'
        END AS event_status,
        e.created_at,
        e.updated_at
    FROM events e
    INNER JOIN users u
        ON e.event_admin_id = u.id
`;
