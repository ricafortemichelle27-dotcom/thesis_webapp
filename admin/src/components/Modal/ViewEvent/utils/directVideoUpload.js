import { apiUrl } from "../../../../utils/api.js";

export const MAX_WELCOME_VIDEO_BYTES = 50 * 1024 * 1024;
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const ALLOWED_VIDEO_EXTENSIONS = /\.(mp4|webm|mov)$/i;

/**
 * Upload a welcome video directly from the browser to Cloudinary using a backend-signed
 * payload, reporting live percentage progress (0..100). Returns `{ directUpload: false }`
 * when the backend has no Cloudinary credentials configured.
 */
export async function uploadWelcomeVideoDirectly({ eventId, userId, file, onProgress }) {
    if (!file) {
        return { directUpload: false };
    }

    const mimeType = String(file.type || "").toLowerCase();
    const isAllowedType =
        ALLOWED_VIDEO_TYPES.includes(mimeType) ||
        (!mimeType && ALLOWED_VIDEO_EXTENSIONS.test(file.name || ""));
    if (!isAllowedType) {
        throw new Error("Welcome video must be MP4, WebM, or MOV.");
    }

    if (file.size > MAX_WELCOME_VIDEO_BYTES) {
        throw new Error("Welcome video must be 50 MB or smaller.");
    }

    const sigResponse = await fetch(apiUrl(`/api/events/${eventId}/welcome-video-signature`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requested_by_user_id: userId }),
    });

    const sigData = await sigResponse.json().catch(() => ({}));
    if (!sigResponse.ok) {
        throw new Error(sigData?.message || "Unable to prepare video upload.");
    }

    if (!sigData.directUpload) {
        return { directUpload: false };
    }

    onProgress?.(0);

    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", sigData.apiKey);
        formData.append("timestamp", String(sigData.timestamp));
        formData.append("folder", sigData.folder);
        formData.append("signature", sigData.signature);

        xhr.open("POST", sigData.uploadUrl);

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable && event.total > 0) {
                const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
                onProgress?.(percent);
            }
        };

        xhr.onload = () => {
            let payload = {};
            try {
                payload = JSON.parse(xhr.responseText || "{}");
            } catch {
                payload = {};
            }

            if (xhr.status >= 200 && xhr.status < 300 && payload?.secure_url) {
                onProgress?.(100);
                resolve({
                    directUpload: true,
                    url: payload.secure_url,
                    publicId: payload.public_id || "",
                });
                return;
            }

            reject(new Error(payload?.error?.message || "Direct video upload failed."));
        };

        xhr.onerror = () => {
            reject(
                new Error(
                    "Video upload interrupted. Please check your connection and try again."
                )
            );
        };

        xhr.onabort = () => {
            reject(
                new Error(
                    "Video upload interrupted. Please check your connection and try again."
                )
            );
        };

        xhr.send(formData);
    });
}
