import {
    cloudinary,
    configureCloudinary,
    hasCloudinaryCredentials,
} from "./config.js";
import {
    deleteLocalAsset,
    resolveImageFallbackExt,
    resolveVideoFallbackExt,
    sanitizeBaseName,
    saveBufferLocally,
} from "./localStorage.js";

const uploadStreamToCloudinary = (file, options) => {
    if (!hasCloudinaryCredentials()) {
        return Promise.reject(new Error("Cloudinary credentials are missing."));
    }

    configureCloudinary();

    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
            if (error) {
                reject(error);
                return;
            }

            resolve({
                url: result.secure_url,
                publicId: result.public_id,
            });
        });

        uploadStream.end(file.buffer);
    });
};

/** Upload a PDF buffer to Cloudinary, falling back to local storage on failure. */
export const uploadPdfToCloudinary = async (file, folder) => {
    const publicId = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${sanitizeBaseName(file?.originalname)}.pdf`;

    try {
        return await uploadStreamToCloudinary(file, {
            folder,
            public_id: publicId,
            resource_type: "raw",
        });
    } catch (error) {
        console.warn("Cloudinary PDF upload failed, storing locally:", error?.message || error);
        return saveBufferLocally(file, folder, ".pdf");
    }
};

/** Delete either a local upload asset or a remote Cloudinary asset. */
export const deleteCloudinaryAsset = async (publicId, resourceType = "raw") => {
    if (!publicId) {
        return;
    }

    if (String(publicId).startsWith("local:")) {
        await deleteLocalAsset(publicId);
        return;
    }

    try {
        configureCloudinary();
        await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
            invalidate: true,
        });
    } catch (error) {
        console.warn("Cloudinary delete warning:", error?.message || error);
    }
};

/** Download a Cloudinary raw PDF using a short-lived signed URL when public delivery returns 401/403. */
export const downloadCloudinaryRawPdf = async (fileUrl) => {
    if (!hasCloudinaryCredentials()) {
        throw new Error("Cloudinary credentials are missing.");
    }

    configureCloudinary();

    const parsed = new URL(fileUrl);
    if (parsed.hostname !== "res.cloudinary.com") {
        throw new Error("URL is not a Cloudinary asset.");
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const escapedCloud = String(cloudName).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = parsed.pathname.match(new RegExp(`^/${escapedCloud}/raw/upload/(?:v\\d+/)?(.+)$`));
    if (!match) {
        throw new Error("Unsupported Cloudinary raw PDF URL format.");
    }

    const publicId = decodeURIComponent(match[1]);
    const signedUrl = cloudinary.utils.private_download_url(publicId, "", {
        resource_type: "raw",
        type: "upload",
        expires_at: Math.floor(Date.now() / 1000) + 120,
    });

    const response = await fetch(signedUrl);
    if (!response.ok) {
        throw new Error(`Unable to download Cloudinary PDF (${response.status}).`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length === 0) {
        throw new Error("Downloaded Cloudinary PDF is empty.");
    }
    return buffer;
};

/** Upload an image buffer to Cloudinary, falling back to local storage on failure. */
export const uploadImageToCloudinary = async (file, folder) => {
    try {
        return await uploadStreamToCloudinary(file, {
            folder,
            resource_type: "image",
            allowed_formats: ["jpg", "jpeg", "png", "webp"],
        });
    } catch (error) {
        console.warn("Cloudinary image upload failed, storing locally:", error?.message || error);
        return saveBufferLocally(file, folder, resolveImageFallbackExt(file));
    }
};

/** Upload a video buffer to Cloudinary, falling back to local storage on failure. */
export const uploadVideoToCloudinary = async (file, folder) => {
    try {
        return await uploadStreamToCloudinary(file, {
            folder,
            resource_type: "video",
            allowed_formats: ["mp4", "webm", "mov"],
        });
    } catch (error) {
        console.warn("Cloudinary video upload failed, storing locally:", error?.message || error);
        return saveBufferLocally(file, folder, resolveVideoFallbackExt(file));
    }
};

/** Generate a short-lived signed payload for direct browser-to-Cloudinary video uploads. */
export const createCloudinaryVideoUploadSignature = (folder) => {
    if (!hasCloudinaryCredentials()) {
        return { directUpload: false };
    }

    configureCloudinary();
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
        { folder, timestamp },
        process.env.CLOUDINARY_API_SECRET
    );

    return {
        directUpload: true,
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        apiKey: process.env.CLOUDINARY_API_KEY,
        timestamp,
        folder,
        signature,
        uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/video/upload`,
    };
};
