import { notifyAuthUserUpdated } from "../liveUpdates.js";

/** Store a cookie (and mirror the `user` cookie to localStorage + live listeners). */
export const setCookie = (name, value, days) => {
    let expires = "";

    if (days) {
        const date = new Date();
        date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
        expires = "; expires=" + date.toUTCString();
    }

    const val = typeof value === "object" ? JSON.stringify(value) : value;
    document.cookie = name + "=" + encodeURIComponent(val) + expires + "; path=/";

    if (name === "user") {
        localStorage.setItem(name, val);
        notifyAuthUserUpdated(typeof value === "object" ? value : null);
    }
};

/** Read a cookie by name, preferring `localStorage` for `user` to avoid cross-port collisions. */
export const getCookie = (name) => {
    // Login stores the response here. A cookie from another localhost
    // app can contain an older user because cookies are shared across ports.
    if (name === "user") {
        const savedUser = localStorage.getItem(name);
        if (savedUser) return savedUser;
    }

    const cookies = document.cookie.split(";");
    for (const cookie of cookies) {
        const separatorIndex = cookie.indexOf("=");
        const key = cookie.slice(0, separatorIndex).trim();
        const value = cookie.slice(separatorIndex + 1);

        if (key === name) {
            return decodeURIComponent(value);
        }
    }

    return localStorage.getItem(name);
};

/** Remove a cookie and its localStorage shadow copy. */
export const deleteCookie = (name) => {
    document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    localStorage.removeItem(name);

    if (name === "user") {
        notifyAuthUserUpdated(null);
    }
};

/** Parse the current logged-in admin user payload from storage/cookie. */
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
