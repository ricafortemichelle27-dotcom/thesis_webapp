import { notifyAuthUserUpdated } from "../liveUpdates.js";

/**
 * Store session values in per-tab `sessionStorage` so each browser tab can
 * stay logged in with a different admin account independently.
 */
export const setCookie = (name, value) => {
    const val = typeof value === "object" ? JSON.stringify(value) : value;
    window.sessionStorage.setItem(name, val);

    if (name === "user") {
        notifyAuthUserUpdated(typeof value === "object" ? value : null);
    }
};

/** Read a session value strictly from the current tab's `sessionStorage`. */
export const getCookie = (name) => {
    return window.sessionStorage.getItem(name);
};

/** Remove a session value from the current tab's `sessionStorage`. */
export const deleteCookie = (name) => {
    window.sessionStorage.removeItem(name);

    if (name === "user") {
        notifyAuthUserUpdated(null);
    }
};

/** Parse the current tab's logged-in admin user payload from `sessionStorage`. */
export const getCurrentUser = () => {
    const userCookie = getCookie("user");
    if (!userCookie) {
        return null;
    }

    try {
        return JSON.parse(userCookie);
    } catch {
        return null;
    }
};
