import path from "node:path";
import { v2 as cloudinary } from "cloudinary";

export const uploadsRoot = path.resolve(process.cwd(), "uploads");

/** Configure the Cloudinary SDK from environment variables. */
export const configureCloudinary = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });
};

/** Return true when all required Cloudinary credentials are set. */
export const hasCloudinaryCredentials = () =>
    Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
            process.env.CLOUDINARY_API_KEY &&
            process.env.CLOUDINARY_API_SECRET
    );

export { cloudinary };
