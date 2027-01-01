const STORAGE_PREFIX = "wis_notification_state:";
const DISMISS_EVENT = "wis:notifications-dismissed-updated";
const MAX_DISMISSED_ACTIVITIES = 100;

function getStorageKey(userId) {
    return `${STORAGE_PREFIX}${userId ?? "guest"}`;
}

/** Return the user's current local calendar date in `YYYY-MM-DD`. */
export function getTodayLocalKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function readState(userId) {
    if (typeof window === "undefined" || !window.localStorage) {
        return { dismissedActivities: [], dismissedActions: {} };
    }

    try {
        const raw = window.localStorage.getItem(getStorageKey(userId));
        if (!raw) return { dismissedActivities: [], dismissedActions: {} };
        const parsed = JSON.parse(raw);
        return {
            dismissedActivities: Array.isArray(parsed?.dismissedActivities)
                ? parsed.dismissedActivities
                : [],
            dismissedActions:
                parsed?.dismissedActions && typeof parsed.dismissedActions === "object"
                    ? parsed.dismissedActions
                    : {},
        };
    } catch {
        return { dismissedActivities: [], dismissedActions: {} };
    }
}

function writeState(userId, state, notify = true) {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
        window.localStorage.setItem(getStorageKey(userId), JSON.stringify(state));
        if (notify) {
            window.dispatchEvent(new CustomEvent(DISMISS_EVENT, { detail: { userId } }));
        }
    } catch {
        // Ignore storage quota/access errors cleanly.
    }
}

/** Subscribe to notification/pending-action dismissal updates across components and tabs. */
export function subscribeNotificationStateChanged(callback) {
    if (typeof window === "undefined") return () => {};
    const handleCustom = () => callback();
    const handleStorage = (event) => {
        if (!event.key || event.key.startsWith(STORAGE_PREFIX)) {
            callback();
        }
    };
    window.addEventListener(DISMISS_EVENT, handleCustom);
    window.addEventListener("storage", handleStorage);
    return () => {
        window.removeEventListener(DISMISS_EVENT, handleCustom);
        window.removeEventListener("storage", handleStorage);
    };
}

/** Dismiss an activity notification permanently once clicked. */
export function dismissActivityNotification(userId, activityId) {
    if (!activityId) return;
    const state = readState(userId);
    if (state.dismissedActivities.includes(activityId)) return;
    const nextActivities = [...state.dismissedActivities, activityId].slice(
        -MAX_DISMISSED_ACTIVITIES
    );
    writeState(userId, {
        ...state,
        dismissedActivities: nextActivities,
    });
}

/**
 * Dismiss a pending action for the rest of today.
 * If it remains unresolved on a later calendar day, it resurfaces as a Reminder.
 */
export function dismissPendingAction(userId, action, todayKey = getTodayLocalKey()) {
    if (!action?.id) return;
    const state = readState(userId);
    const targetIds = Array.isArray(action.targetIds)
        ? action.targetIds.map(Number).filter(Number.isFinite)
        : [];
    writeState(userId, {
        ...state,
        dismissedActions: {
            ...state.dismissedActions,
            [action.id]: {
                dismissedDate: todayKey,
                targetIds,
            },
        },
    });
}

/** Filter out activity notifications the user has already clicked/dismissed. */
export function filterVisibleActivities(userId, rawActivities = []) {
    if (!Array.isArray(rawActivities) || rawActivities.length === 0) return [];
    const state = readState(userId);
    const dismissedSet = new Set(state.dismissedActivities);
    return rawActivities.filter((activity) => activity?.id && !dismissedSet.has(activity.id));
}

/**
 * Determine which pending actions should be shown right now:
 * - Unclicked actions appear normally.
 * - Actions clicked today stay hidden today (unless brand-new targetIds arrive).
 * - Actions clicked on a previous day that are STILL unresolved resurface as a Reminder.
 */
export function resolveVisiblePendingActions(
    userId,
    rawActions = [],
    todayKey = getTodayLocalKey()
) {
    const actions = Array.isArray(rawActions) ? rawActions : [];
    const state = readState(userId);
    const activeIds = new Set(actions.map((action) => action?.id).filter(Boolean));

    // Prune resolved actions so future occurrences show fresh without stale Reminder badges.
    let pruned = false;
    const nextDismissedActions = { ...state.dismissedActions };
    for (const key of Object.keys(nextDismissedActions)) {
        if (!activeIds.has(key)) {
            delete nextDismissedActions[key];
            pruned = true;
        }
    }
    if (pruned) {
        writeState(userId, { ...state, dismissedActions: nextDismissedActions }, false);
    }

    const visible = [];
    for (const action of actions) {
        if (!action?.id) continue;
        const record = nextDismissedActions[action.id];
        if (!record) {
            visible.push({ ...action, isReminder: false });
            continue;
        }

        const currentIds = Array.isArray(action.targetIds)
            ? action.targetIds.map(Number).filter(Number.isFinite)
            : [];
        const previousIdSet = new Set(
            Array.isArray(record.targetIds) ? record.targetIds.map(Number) : []
        );
        const hasNewTarget = currentIds.some((id) => !previousIdSet.has(id));

        if (hasNewTarget) {
            visible.push({ ...action, isReminder: false });
            continue;
        }

        if (record.dismissedDate === todayKey) {
            // Clicked today and no new items arrived — stay hidden until tomorrow.
            continue;
        }

        // Clicked on an earlier day and still unresolved — resurface as a Reminder.
        visible.push({
            ...action,
            isReminder: true,
            reminderLabel: "Reminder",
            description: `Reminder: ${action.description} (still unresolved)`,
        });
    }

    return visible;
}
