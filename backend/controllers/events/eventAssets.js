import { deleteCloudinaryAsset, uploadPdfToCloudinary } from "../../utils/cloudinary.js";

/** Upload event approval letter and certificate template PDFs, rolling back on partial failure. */
export const uploadEventFilesToCloudinary = async (files) => {
    const uploadedAssets = [];
    const uploadedFiles = {};

    try {
        const fileEntries = [
            ["letter_of_approval", "thesis-events/lettersOfApproval"],
            ["certificate_template", "thesis-events/certificateTemplates"],
        ];

        for (const [fieldName, folder] of fileEntries) {
            const file = files?.[fieldName]?.[0];
            if (!file) {
                continue;
            }

            const uploadedFile = await uploadPdfToCloudinary(file, folder);
            uploadedFiles[fieldName] = uploadedFile.url;
            uploadedAssets.push(uploadedFile.publicId);
        }

        return { uploadedFiles, uploadedAssets };
    } catch (error) {
        await Promise.allSettled(
            uploadedAssets.map((publicId) => deleteCloudinaryAsset(publicId))
        );
        throw error;
    }
};

/** Best-effort cleanup of uploaded event assets when persistence fails. */
export const cleanupUploadedAssets = async (publicIds) => {
    await Promise.allSettled(publicIds.map((publicId) => deleteCloudinaryAsset(publicId)));
};
