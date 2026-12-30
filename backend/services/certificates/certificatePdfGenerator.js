import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, PDFTextField, StandardFonts, rgb } from "pdf-lib";
import { downloadCloudinaryRawPdf } from "../../utils/cloudinary.js";

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const UPLOADS_ROOT = path.resolve(BACKEND_ROOT, "uploads");
const NAME_FIELD_PATTERN = /^(student_?name|recipient_?name|participant_?name|full_?name|name)$/i;

function sanitizeFilenamePart(value, fallback, maxLength) {
    const cleaned = String(value || fallback)
        .replace(/[^A-Za-z0-9_-]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, maxLength);
    return cleaned || fallback;
}

/** Build a sanitized PDF attachment filename for an event and optional student name. */
export function buildCertificateFilename(eventName, studentName = "") {
    const safeEvent = sanitizeFilenamePart(eventName, "Event", 60);
    const trimmedStudent = String(studentName || "").trim();
    if (!trimmedStudent) {
        return `${safeEvent}_Certificate.pdf`;
    }
    const safeStudent = sanitizeFilenamePart(trimmedStudent, "Participant", 40);
    return `${safeEvent}_${safeStudent}_Certificate.pdf`;
}

/** Load raw certificate PDF template bytes from an HTTP(S) URL or backend uploads path. */
export async function loadCertificateTemplateBytes(certificateTemplate) {
    const rawTemplate = String(certificateTemplate || "").trim();
    if (!rawTemplate) {
        throw new Error("Certificate template path is missing for this event.");
    }

    if (/^https?:\/\//i.test(rawTemplate)) {
        const response = await fetch(rawTemplate);
        if (!response.ok) {
            if (
                (response.status === 401 || response.status === 403) &&
                /^https?:\/\/res\.cloudinary\.com\//i.test(rawTemplate)
            ) {
                return downloadCloudinaryRawPdf(rawTemplate);
            }
            throw new Error(`Unable to download certificate template (${response.status}).`);
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        if (buffer.length === 0) {
            throw new Error("Downloaded certificate template file is empty.");
        }
        return buffer;
    }

    const relativePath = rawTemplate.replace(/^[/\\]+/, "");
    const resolvedPath = path.resolve(BACKEND_ROOT, relativePath);
    if (!resolvedPath.startsWith(`${UPLOADS_ROOT}${path.sep}`)) {
        throw new Error("Certificate template path must point inside uploads directory.");
    }

    const content = await fs.readFile(resolvedPath);
    if (content.length === 0) {
        throw new Error("Certificate template file on disk is empty.");
    }

    return content;
}

function resolveNameYRatio() {
    const parsed = Number(process.env.CERTIFICATE_NAME_Y_RATIO);
    if (Number.isFinite(parsed) && parsed > 0.1 && parsed < 0.9) {
        return parsed;
    }
    return 0.5;
}

/**
 * Stamp a student's name into an uploaded PDF template in-memory (filling matching AcroForm
 * text fields when present, otherwise drawing centered bold text on page 1).
 */
export async function generatePersonalizedCertificatePdf({
    templateBytes,
    studentName,
    eventName,
}) {
    const pdfDoc = await PDFDocument.load(templateBytes);
    const displayName = String(studentName || "")
        .trim()
        .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    if (displayName) {
        let filledFormField = false;
        try {
            const form = pdfDoc.getForm();
            const fields = form.getFields();
            for (const field of fields) {
                if (field instanceof PDFTextField && NAME_FIELD_PATTERN.test(field.getName().trim())) {
                    field.setText(displayName);
                    filledFormField = true;
                }
            }
            if (filledFormField) {
                form.flatten();
            }
        } catch {
            filledFormField = false;
        }

        if (!filledFormField) {
            const page = pdfDoc.getPages()[0];
            if (page) {
                const { width, height } = page.getSize();
                const font = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
                const maxWidth = width * 0.78;
                let fontSize = Math.min(34, Math.max(20, width * 0.042));

                while (fontSize > 14 && font.widthOfTextAtSize(displayName, fontSize) > maxWidth) {
                    fontSize -= 1;
                }

                const textWidth = font.widthOfTextAtSize(displayName, fontSize);
                const x = (width - textWidth) / 2;
                const y = height * resolveNameYRatio();

                page.drawText(displayName, {
                    x,
                    y,
                    size: fontSize,
                    font,
                    color: rgb(0.11, 0.14, 0.22),
                });
            }
        }
    }

    const pdfBytes = await pdfDoc.save();
    return {
        filename: buildCertificateFilename(eventName, displayName),
        content: Buffer.from(pdfBytes),
        contentType: "application/pdf",
    };
}
