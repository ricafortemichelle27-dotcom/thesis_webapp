/**
 * Build React Router destination path and highlight state for a dashboard pending action.
 */
export function buildPendingActionNavigation(action) {
    const ids = Array.isArray(action?.targetIds) ? action.targetIds : [];
    const nonce = Date.now();

    if (action?.id === "pending-students") {
        return {
            path: "/users",
            state: {
                highlight: {
                    kind: "pending-students",
                    userType: "Students",
                    studentStatus: "Pending",
                    ids,
                    nonce,
                },
            },
        };
    }

    if (action?.id === "missing-templates") {
        return {
            path: "/certificate",
            state: {
                highlight: {
                    kind: "missing-templates",
                    ids,
                    nonce,
                },
            },
        };
    }

    if (action?.id === "kiosk-config") {
        return {
            path: "/events",
            state: {
                highlight: {
                    kind: "kiosk-config",
                    tab: "approved",
                    ids,
                    nonce,
                },
            },
        };
    }

    return {
        path: "/events",
        state: {
            highlight: {
                kind: "pending-events",
                tab: "pending",
                ids,
                nonce,
            },
        },
    };
}

/**
 * Build React Router destination path and highlight state for a recent activity notification.
 */
export function buildActivityNavigation(activity) {
    const idStr = String(activity?.id || "");
    const eventId = activity?.eventId;
    const ids = eventId != null ? [eventId] : [];
    const nonce = Date.now();

    if (idStr.startsWith("cert-")) {
        return {
            path: "/certificate",
            state: {
                highlight: {
                    kind: "certificate-event",
                    ids,
                    nonce,
                },
            },
        };
    }

    if (idStr.startsWith("checkin-")) {
        return {
            path: "/events",
            state: {
                highlight: {
                    kind: "checkin-event",
                    tab: "approved",
                    ids,
                    nonce,
                },
            },
        };
    }

    const validTabs = ["pending", "approved", "declined"];
    const tab = validTabs.includes(activity?.eventStatus) ? activity.eventStatus : "all";
    return {
        path: "/events",
        state: {
            highlight: {
                kind: "event",
                tab,
                ids,
                nonce,
            },
        },
    };
}
