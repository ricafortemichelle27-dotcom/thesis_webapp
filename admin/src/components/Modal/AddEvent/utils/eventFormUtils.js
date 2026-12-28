export const allDepartmentsLabel = "All Departments";
export const allMajorProgramsLabel = "All Major/Programs";
export const allYearLevelsLabel = "All Year Levels";

export const yearLevelOptions = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

/** Convert stored 12-hour parts into an HTML time-input string (`HH:MM`). */
export const toTimeInput = (hour, minute, period) => {
    if (!hour || !period) return "";
    return (
        String((Number(hour) % 12) + (period === "PM" ? 12 : 0)).padStart(2, "0") +
        ":" +
        minute
    );
};

/** Parse an HTML time-input string (`HH:MM`) back into 12-hour state setters. */
export const updateTimeInput = (value, setHour, setMinute, setPeriod) => {
    const [hour, minute] = value.split(":");
    setHour(value ? String(Number(hour) % 12 || 12) : "");
    setMinute(minute || "00");
    setPeriod(value ? (Number(hour) >= 12 ? "PM" : "AM") : "");
};

/** Parse a backend time string (`HH:MM[:SS]`) into initial form parts. */
export const parseTimeValue = (timeValue) => {
    if (!timeValue) {
        return {
            hour: "",
            minute: "00",
            period: "",
        };
    }

    const [hourString, minuteString] = timeValue.split(":");
    const hour = Number(hourString);
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;

    return {
        hour: String(displayHour),
        minute: minuteString || "00",
        period,
    };
};

/** Format dropdown trigger label for multi-select academic options. */
export const getDropdownText = (items, placeholder, allLabel) => {
    if (!items.length) {
        return placeholder;
    }
    if (items.includes(allLabel)) {
        return allLabel;
    }
    if (items.length === 1) {
        return items[0];
    }
    return `${items.length} selected`;
};

/** Describe an uploaded or existing PDF attachment file for the document box. */
export const formatUploadedSubtext = (file) => {
    if (!file) {
        return "PDF files only";
    }
    if (typeof file.size === "number" && file.size > 0) {
        return `Uploaded (${(file.size / 1024).toFixed(1)} KB) • Click to replace`;
    }
    return "Existing PDF attached • Click to replace";
};

/** Extract the leaf filename from a path or File object. */
export const getUploadedDisplayName = (file, fallbackLabel) => {
    if (!file?.name) {
        return fallbackLabel;
    }
    const parts = String(file.name).split("/");
    return parts[parts.length - 1] || file.name;
};
