import fs from "node:fs/promises";
import path from "node:path";
import { uploadsRoot } from "./config.js";

/** Sanitize an uploaded filename's stem for safe storage paths. */
export const sanitizeBaseName = (fileName = "event-file") => {
    const ext = path.extname(fileName);
    const nameWithoutExt = ext ? fileName.slice(0, -ext.length) : fileName;
    const baseName = nameWithoutExt
        .replace(/[^a-zA-Z0-9_-]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");

    return baseName || "event-file";
};

/** Sanitize a logical upload subfolder beneath the uploads directory. */
export const resolveSubFolder = (folder = "general") => {
    const cleaned = String(folder)
        .replace(/^thesis-events\/?/, "")
        .replace(/[^a-zA-Z0-9/_-]/g, "")
        .replace(/^\/+|\/+$/g, "");

    return cleaned || "general";
};

/** Infer a safe image file extension from a file's MIME type. */
export const resolveImageFallbackExt = (file) => {
    if (file?.mimetype === "image/png") return ".png";
    if (file?.mimetype === "image/webp") return ".webp";
    return ".jpg";
};

/** Infer a safe video file extension from a file's MIME type. */
export const resolveVideoFallbackExt = (file) => {
    if (file?.mimetype === "video/webm") return ".webm";
    if (file?.mimetype === "video/quicktime") return ".mov";
    return ".mp4";
};

/** Persist an uploaded buffer inside the local uploads directory as a fallback. */
export const saveBufferLocally = async (file, folder, fallbackExt = "") => {
    const subFolder = resolveSubFolder(folder);
    const rawExt = path.extname(file?.originalname || "") || fallbackExt;
    const ext = rawExt.toLowerCase().replace(/[^a-z0-9.]/g, "");
    const uniqueFileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${sanitizeBaseName(file?.originalname)}${ext}`;
    const targetDir = path.resolve(uploadsRoot, subFolder);
    const targetPath = path.resolve(targetDir, uniqueFileName);

    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(targetPath, file.buffer);

    return {
        url: `/uploads/${subFolder}/${uniqueFileName}`,
        publicId: `local:${subFolder}/${uniqueFileName}`,
    };
};

/** Delete a previously stored local asset by its `local:` publicId prefix. */
export const deleteLocalAsset = async (publicId) => {
    const relativePath = String(publicId).slice("local:".length);
    const targetPath = path.resolve(uploadsRoot, relativePath);
    if (targetPath.startsWith(uploadsRoot + path.sep)) {
        await fs.unlink(targetPath).catch(() => {});
    }
};
