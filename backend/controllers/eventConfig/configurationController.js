import db from "../../config/db.js";
import { getEventById } from "../../models/eventModel.js";
import {
    createCloudinaryVideoUploadSignature,
    deleteCloudinaryAsset,
    uploadImageToCloudinary,
    uploadVideoToCloudinary,
} from "../../utils/cloudinary.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { syncEventSpeakers } from "./speakerSync.js";
import { badRequest, normalizeSpeakersPayload, normalizeTime } from "./validation.js";

/** Issue a short-lived Cloudinary signature for direct browser welcome-video uploads. */
export async function createWelcomeVideoUploadSignature(req, res) {
    try {
        const event = await getEventById(req.params.id);
        if (!event) return res.status(404).json({ message: "Event not found." });

        if (event.status !== "approved") {
            return res.status(403).json({
                message:
                    "Event information, pictures, and speakers can only be edited once the event is approved by the System Admin.",
            });
        }

        const actorId = req.body?.requested_by_user_id;
        const [actors] = await db.query("SELECT id, role FROM users WHERE id = ?", [
            actorId || null,
        ]);
        const actor = actors[0];
        if (
            !actor ||
            !(
                actor.role === "system_admin" ||
                (actor.role === "event_admin" &&
                    Number(actor.id) === Number(event.event_admin_id))
            )
        ) {
            return res.status(403).json({ message: "You can only configure your own events." });
        }

        return res.json(createCloudinaryVideoUploadSignature("thesis-events/welcome-videos"));
    } catch (error) {
        console.error("Welcome video signature error:", error);
        return res.status(500).json({ message: "Unable to prepare video upload." });
    }
}

/** Save kiosk theme, branding photos, photobooth window, and speakers for an event. */
export async function saveEventConfiguration(req, res) {
    const uploaded = [];
    let connection;
    let committed = false;

    try {
        const event = await getEventById(req.params.id);
        if (!event) return res.status(404).json({ message: "Event not found." });

        if (event.status !== "approved") {
            return res.status(403).json({
                message:
                    "Event information, pictures, and speakers can only be edited once the event is approved by the System Admin.",
            });
        }

        const actorId = req.body.requested_by_user_id;
        const [actors] = await db.query("SELECT id, role FROM users WHERE id = ?", [
            actorId || null,
        ]);
        const actor = actors[0];
        if (
            !actor ||
            !(
                actor.role === "system_admin" ||
                (actor.role === "event_admin" &&
                    Number(actor.id) === Number(event.event_admin_id))
            )
        ) {
            return res.status(403).json({ message: "You can only configure your own events." });
        }

        const mode = req.body.kiosk_theme_mode;
        if (!["wis", "custom"].includes(mode)) throw badRequest("Choose WIS or Custom theme.");

        const start = normalizeTime(req.body.photobooth_start);
        const end = normalizeTime(req.body.photobooth_end);
        if (Boolean(start) !== Boolean(end) || (start && start >= end)) {
            throw badRequest(
                "Provide both photobooth times, with the end later than the start, or leave both empty."
            );
        }

        const photos = req.files?.speaker_photos || [];
        const normalized = normalizeSpeakersPayload(req.body.speakers, event.speakers, photos);

        const description =
            typeof req.body.event_description === "string"
                ? req.body.event_description.trim()
                : "";
        if (description.length > 10000) {
            throw badRequest("Event description must be 10,000 characters or fewer.");
        }

        const guestSectionLabel =
            typeof req.body.guest_section_label === "string"
                ? req.body.guest_section_label.trim()
                : "";
        if (guestSectionLabel.length > 100) {
            throw badRequest("Guest section title must be 100 characters or fewer.");
        }

        const rawWelcomeMediaType = req.body.welcome_media_type;
        const welcomeMediaType =
            rawWelcomeMediaType === undefined || rawWelcomeMediaType === ""
                ? event.welcome_media_type || "none"
                : String(rawWelcomeMediaType).trim().toLowerCase();
        if (!["none", "video", "slideshow"].includes(welcomeMediaType)) {
            throw badRequest("Choose Cover Photo Only, Welcome Video, or Photo Slideshow.");
        }

        const removeWelcomeVideo = ["1", "true"].includes(
            String(req.body.remove_welcome_video || "").trim().toLowerCase()
        );

        const existingSlides = Array.isArray(event.welcome_slideshow_photos)
            ? event.welcome_slideshow_photos
            : [];
        const existingSlideSet = new Set(existingSlides);
        let keptExistingSlides = [...existingSlides];
        if (req.body.existing_slideshow_photos !== undefined) {
            try {
                const parsed = JSON.parse(req.body.existing_slideshow_photos || "[]");
                if (!Array.isArray(parsed)) {
                    throw new Error("Invalid slideshow photos payload.");
                }
                keptExistingSlides = parsed.filter(
                    (url) => typeof url === "string" && existingSlideSet.has(url)
                );
            } catch {
                throw badRequest("Invalid existing slideshow photos list.");
            }
        }

        const newSlideshowFiles = req.files?.welcome_slideshow_photos || [];
        if (keptExistingSlides.length + newSlideshowFiles.length > 12) {
            throw badRequest("You can upload up to 12 slideshow photos.");
        }

        const upload = async (file, folder) => {
            const asset = await uploadImageToCloudinary(file, folder);
            uploaded.push({ publicId: asset.publicId, resourceType: "image" });
            return asset.url;
        };

        const uploadVideo = async (file, folder) => {
            const asset = await uploadVideoToCloudinary(file, folder);
            uploaded.push({ publicId: asset.publicId, resourceType: "video" });
            return asset.url;
        };

        const logo = req.files?.event_logo?.[0]
            ? await upload(req.files.event_logo[0], "thesis-events/logos")
            : event.event_logo;
        const background = req.files?.background_display_photo?.[0]
            ? await upload(req.files.background_display_photo[0], "thesis-events/backgrounds")
            : event.background_display_photo;

        const welcomeVideoFile = req.files?.welcome_video?.[0];
        const providedVideoUrl =
            typeof req.body.welcome_video_url === "string"
                ? req.body.welcome_video_url.trim()
                : "";
        const providedVideoPublicId =
            typeof req.body.welcome_video_public_id === "string"
                ? req.body.welcome_video_public_id.trim()
                : "";
        let welcomeVideoUrl = event.welcome_video_url || null;
        if (welcomeVideoFile) {
            welcomeVideoUrl = await uploadVideo(welcomeVideoFile, "thesis-events/welcome-videos");
        } else if (providedVideoUrl) {
            const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
            const allowedPrefix = cloudName
                ? `https://res.cloudinary.com/${cloudName}/video/upload/`
                : "";
            const isExisting = providedVideoUrl === event.welcome_video_url;
            const isAllowedCloudUrl =
                Boolean(allowedPrefix) && providedVideoUrl.startsWith(allowedPrefix);
            if (!isExisting && !isAllowedCloudUrl) {
                throw badRequest("Invalid welcome video URL.");
            }
            welcomeVideoUrl = providedVideoUrl;
            if (providedVideoPublicId && !isExisting) {
                uploaded.push({ publicId: providedVideoPublicId, resourceType: "video" });
            }
        } else if (removeWelcomeVideo) {
            welcomeVideoUrl = null;
        }

        const uploadedSlideUrls = [];
        for (const slideFile of newSlideshowFiles) {
            uploadedSlideUrls.push(await upload(slideFile, "thesis-events/welcome-slides"));
        }
        const slideshowUrls = [...keptExistingSlides, ...uploadedSlideUrls];

        if (welcomeMediaType === "video" && !welcomeVideoUrl) {
            throw badRequest(
                "Please upload a welcome video or select another welcome display option."
            );
        }
        if (welcomeMediaType === "slideshow" && slideshowUrls.length === 0) {
            throw badRequest(
                "Please upload at least one slideshow photo or select another welcome display option."
            );
        }

        for (const speaker of normalized) {
            if (speaker.photoIndex != null) {
                speaker.photo = await upload(
                    photos[speaker.photoIndex],
                    "thesis-events/speakers"
                );
            }
        }

        connection = await db.getConnection();
        await connection.beginTransaction();
        const [locked] = await connection.query(
            "SELECT event_admin_id, status FROM events WHERE id = ? FOR UPDATE",
            [event.id]
        );
        if (
            !locked.length ||
            (actor.role !== "system_admin" &&
                Number(locked[0].event_admin_id) !== Number(actor.id))
        ) {
            throw Object.assign(
                new Error("Event ownership changed. Reload and try again."),
                { status: 409 }
            );
        }
        if (locked[0].status !== "approved") {
            throw Object.assign(
                new Error("Event approval status changed. Reload and try again."),
                { status: 409 }
            );
        }

        await connection.query(
            `UPDATE events SET event_description = ?, kiosk_theme_mode = ?, event_logo = ?,
                background_display_photo = ?, welcome_media_type = ?, welcome_video_url = ?,
                welcome_slideshow_photos = ?, guest_section_label = ?, photobooth_start = ?, photobooth_end = ? WHERE id = ?`,
            [
                description,
                mode,
                logo,
                background,
                welcomeMediaType,
                welcomeVideoUrl,
                slideshowUrls.length > 0 ? JSON.stringify(slideshowUrls) : null,
                guestSectionLabel || null,
                start,
                end,
                event.id,
            ]
        );

        await syncEventSpeakers(connection, event.id, normalized);

        await connection.commit();
        committed = true;
        connection.release();
        connection = null;

        publishLiveUpdate("events", { action: "configured", entityId: Number(event.id) });
        return res.json({
            message: "Event configuration saved.",
            event: await getEventById(event.id),
        });
    } catch (error) {
        if (connection && !committed) {
            await connection
                .rollback()
                .catch((rollbackError) =>
                    console.error("Configuration rollback error:", rollbackError)
                );
        }
        if (!committed) {
            await Promise.allSettled(
                uploaded.map((item) => deleteCloudinaryAsset(item.publicId, item.resourceType))
            );
        }
        if (!error.status || error.status >= 500) {
            console.error("Event configuration error:", error);
        }
        return res.status(error.status || 500).json({
            message: error.status
                ? error.message
                : committed
                  ? "Configuration saved, but reloading failed. Please refresh."
                  : "Unable to save event configuration.",
        });
    } finally {
        connection?.release();
    }
}
