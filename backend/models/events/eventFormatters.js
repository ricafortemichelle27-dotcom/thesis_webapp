/** Format a timestamp into a short localized 12-hour attendance time label. */
export const formatAttendanceTime = (value) => {
    if (!value) {
        return "—";
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return String(value);
    }

    return parsed.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        ...(process.env.APP_TIMEZONE ? { timeZone: process.env.APP_TIMEZONE } : {}),
    });
};

/** Group an array of row objects into a Map keyed by `keyName`. */
export const groupRowsByKey = (rows, keyName) => {
    const map = new Map();
    for (const row of rows) {
        const key = row[keyName];
        if (!map.has(key)) {
            map.set(key, []);
        }
        map.get(key).push(row);
    }
    return map;
};
