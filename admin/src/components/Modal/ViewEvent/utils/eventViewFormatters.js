import { apiBaseUrl } from "../../../../utils/api.js";

/** Format an event calendar date into a readable full month-day-year string. */
export const formatDisplayDate = (dateValue) => {
    if (!dateValue) return "Not specified";

    const parsedDate = new Date(dateValue);
    if (Number.isNaN(parsedDate.getTime())) {
        return dateValue;
    }

    return parsedDate.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
    });
};

/** Format an `HH:mm[:ss]` event time value into a 12-hour clock label. */
export const formatDisplayTime = (timeValue) => {
    if (!timeValue) return "Not specified";

    const value = String(timeValue);
    // Supports HH:mm:ss / HH:mm values from the database.
    const match = value.match(/^(\d{1,2}):(\d{2})/);
    if (!match) return value;

    const hours = Number(match[1]);
    const minutes = match[2];

    if (hours >= 0 && hours <= 23) {
        const period = hours >= 12 ? "PM" : "AM";
        const displayHour = hours % 12 || 12;
        return `${displayHour}:${minutes} ${period}`;
    }

    return value;
};

/** Resolve an uploaded PDF or asset filename/URL against the backend base URL. */
export const getFileUrl = (fileName) => {
    if (!fileName || fileName === "—") {
        return "";
    }

    if (String(fileName).startsWith("http")) {
        return fileName;
    }

    return `${apiBaseUrl}${String(fileName).startsWith("/") ? "" : "/uploads/"}${fileName}`;
};

/** Join array values for eligibility summary cards with a default fallback. */
export const getEligibilityText = (value, fallback = "All") => {
    if (!value || value.length === 0) {
        return fallback;
    }

    return Array.isArray(value) ? value.join(", ") : value;
};
