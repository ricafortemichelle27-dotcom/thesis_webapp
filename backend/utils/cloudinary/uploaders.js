import {
    cloudinary,
    configureCloudinary,
    hasCloudinaryCredentials,
} from "./config.js";
import {
    deleteLocalAsset,
    resolveImageFallbackExt,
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
