import { useEffect, useRef } from "react";
import { apiBaseUrl } from "../../../../utils/api.js";

/** Preview an uploaded File/Blob via object URL or a saved backend/CDN image path. */
function ImagePreview({ value, label }) {
    const imageRef = useRef(null);

    useEffect(() => {
        if (!value || !imageRef.current) return;
        const objectUrl = value instanceof Blob ? URL.createObjectURL(value) : null;
        imageRef.current.src =
            objectUrl ||
            (/^https?:\/\//.test(value)
                ? value
                : `${apiBaseUrl}${value.startsWith("/") ? "" : "/uploads/"}${value}`);

        return () => {
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [value]);

    return value ? (
        <img ref={imageRef} className="kiosk-image-preview" alt={label} />
    ) : null;
}

export default ImagePreview;
