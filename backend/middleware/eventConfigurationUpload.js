import multer from 'multer';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const IMAGE_FIELD_NAMES = [
    'event_logo',
    'background_display_photo',
    'speaker_photos',
    'welcome_slideshow_photos',
];

// Event images and welcome videos use the same in-memory Multer → Cloudinary architecture as PDFs.
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_VIDEO_SIZE_BYTES, files: 35, fields: 40 },
    fileFilter(req, file, callback) {
        if (file.fieldname === 'welcome_video') {
            if (!ALLOWED_VIDEO_TYPES.includes(file.mimetype)) {
                return callback(Object.assign(new Error('Welcome video must be MP4, WebM, or MOV.'), { status: 400 }));
            }
            return callback(null, true);
        }
        if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
            return callback(Object.assign(new Error('Event images must be JPEG, PNG, or WebP.'), { status: 400 }));
        }
        callback(null, true);
    },
}).fields([
    { name: 'event_logo', maxCount: 1 },
    { name: 'background_display_photo', maxCount: 1 },
    { name: 'speaker_photos', maxCount: 20 },
    { name: 'welcome_video', maxCount: 1 },
    { name: 'welcome_slideshow_photos', maxCount: 12 },
]);

export default function uploadEventConfiguration(req, res, next) {
    upload(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                message:
                    error.code === 'LIMIT_FILE_SIZE'
                        ? 'Uploaded media exceeds the maximum allowed size (50 MB for video, 5 MB for images).'
                        : error.message,
            });
        }

        const hasOversizedImage = IMAGE_FIELD_NAMES.some((fieldName) =>
            (req.files?.[fieldName] || []).some((file) => file.size > MAX_IMAGE_SIZE_BYTES)
        );
        if (hasOversizedImage) {
            return res.status(400).json({ message: 'Each event image must be 5 MB or smaller.' });
        }

        next();
    });
}
