import path from "node:path";
import { getEventById } from "../../models/eventModel.js";
import { loadCertificateTemplateBytes } from "../../services/certificates/certificatePdfGenerator.js";
import { getCachedPdf, setCachedPdf } from "../../utils/responseCache.js";

const ALLOWED_DOC_TYPES = new Set(["letter_of_approval", "certificate_template"]);

function buildSafeInlineFilename(fileRef, fallback) {
    const raw = String(fileRef || "").split("/").pop() || fallback;
    let decoded = raw;
    try {
        decoded = decodeURIComponent(raw);
    } catch {
        decoded = raw;
    }
    const base = path.basename(decoded).replace(/[^A-Za-z0-9._-]+/g, "_");
    if (!base) return `${fallback}.pdf`;
    return base.toLowerCase().endsWith(".pdf") ? base : `${base}.pdf`;
}

/** Stream an event's approval letter or certificate template PDF inline (handling signed Cloudinary URLs). */
export const getEventDocument = async (req, res) => {
    try {
        const { id, docType } = req.params;
        if (!ALLOWED_DOC_TYPES.has(docType)) {
            return res.status(400).json({ message: "Invalid event document type." });
        }

        const event = await getEventById(id);
        if (!event) {
            return res.status(404).json({ message: "Event not found." });
        }

        if (docType === "certificate_template" && !Number(event.is_seminar)) {
            return res.status(404).json({
                message: "Certificates are disabled for non-seminar events.",
            });
        }

        const fileRef = event[docType];
        if (!fileRef) {
            return res.status(404).json({ message: "Requested event document not found." });
        }

        const cacheKey = `${event.id}:${docType}:${fileRef}`;
        const cachedPdf = getCachedPdf(cacheKey);
        if (cachedPdf) {
            res.set({
                "Content-Type": "application/pdf",
                "Content-Disposition": `inline; filename="${cachedPdf.safeName}"`,
                "Cache-Control": "private, max-age=300",
                "X-Cache": "HIT",
            });
            return res.status(200).send(cachedPdf.bytes);
        }

        const pdfBytes = await loadCertificateTemplateBytes(fileRef);
        const safeName = buildSafeInlineFilename(fileRef, docType);
        setCachedPdf(cacheKey, { bytes: pdfBytes, safeName }, 300_000);

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="${safeName}"`,
            "Cache-Control": "private, max-age=300",
            "X-Cache": "MISS",
        });
        return res.status(200).send(pdfBytes);
    } catch (error) {
        console.error("Get event document error:", error);
        return res.status(500).json({
            message: error?.message || "Failed to load event document.",
        });
    }
};
