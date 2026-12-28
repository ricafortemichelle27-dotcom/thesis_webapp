/** Format a recent activity timestamp relative to now, or fall back to short calendar date. */
export const formatRelativeOrClockTime = (value) => {
    if (!value) {
        return "Recently";
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return String(value);
    }

    const diffMs = Date.now() - parsed.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);

    if (diffMinutes < 1) {
        return "Just now";
    }
    if (diffMinutes < 60) {
        return `${diffMinutes} min ago`;
    }

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
        return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
    }

    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
};

/** Format a report date into a full human-readable month-day-year string. */
export const formatDisplayReportDate = (dateValue) => {
    if (!dateValue) {
        return "—";
    }

    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) {
        return String(dateValue);
    }

    return parsed.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
    });
};

/** Format a 24-hour SQL time string (`HH:MM[:SS]`) into a 12-hour AM/PM label. */
export const formatClockTime12 = (timeValue) => {
    if (!timeValue) {
        return "";
    }

    const match = String(timeValue).match(/^(\d{1,2}):(\d{2})/);
    if (!match) {
        return String(timeValue);
    }

    const hours = Number(match[1]);
    const minutes = match[2];
    const period = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 || 12;
    return `${displayHour}:${minutes} ${period}`;
};
