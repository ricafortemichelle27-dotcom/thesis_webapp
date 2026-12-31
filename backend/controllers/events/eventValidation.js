import { createUnauthorizedResponse } from "../../utils/actorContext.js";

/** Parse and validate an optional event eligibility array during event updates. */
export function parseUpdateEligibility(rawEligibility) {
    if (rawEligibility === undefined) {
        return { eligibility: undefined };
    }

    let eligibility;
    try {
        eligibility =
            typeof rawEligibility === "string" ? JSON.parse(rawEligibility) : rawEligibility;
    } catch {
        return { errorStatus: 400, errorMessage: "Eligibility must be valid JSON." };
    }

    const hasInvalidRule =
        !Array.isArray(eligibility) ||
        !eligibility.length ||
        eligibility.some(
            (rule) =>
                !rule ||
                typeof rule.department !== "string" ||
                !rule.department.trim() ||
                rule.department.length > 100 ||
                (rule.major_program != null &&
                    (typeof rule.major_program !== "string" ||
                        rule.major_program.length > 150)) ||
                (rule.year_level != null &&
                    (typeof rule.year_level !== "string" || rule.year_level.length > 50))
        );

    if (hasInvalidRule) {
        return { errorStatus: 400, errorMessage: "Provide valid event eligibility rules." };
    }

    return {
        eligibility: eligibility.map((rule) => ({
            ...rule,
            department: rule.department.trim(),
        })),
    };
}

/** Validate that event start and end times are well-formed and end is after start. */
export function validateEventTimeRange(timeStart, timeEnd) {
    const timePattern = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;
    const toSeconds = (value) => {
        if (typeof value !== "string") return null;
        const match = value.trim().match(timePattern);
        if (!match) return null;
        return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] || 0);
    };

    const startSeconds = toSeconds(timeStart);
    const endSeconds = toSeconds(timeEnd);

    if (startSeconds === null || endSeconds === null) {
        return "Start time and end time must be valid times.";
    }

    if (endSeconds <= startSeconds) {
        return "Event end time must be later than the start time.";
    }

    return null;
}

/**
 * Authorize whether an Event Admin is permitted to modify or delete a target event.
 * Returns null when authorized, or sends the matching 403 JSON response.
 */
export function ensureEventAdminCanMutate(res, actorContext, existingEvent) {
    if (actorContext.role !== "event_admin") {
        return createUnauthorizedResponse(res, "You are not authorized to manage events.");
    }

    if (Number(existingEvent.event_admin_id) !== Number(actorContext.userId)) {
        return createUnauthorizedResponse(res, "You can only manage your own events.");
    }

    if (existingEvent.status === "approved") {
        return createUnauthorizedResponse(
            res,
            "Approved events cannot be edited or deleted through the backend."
        );
    }

    if (!["pending", "declined"].includes(existingEvent.status)) {
        return createUnauthorizedResponse(
            res,
            "Only pending or declined events can be edited or deleted."
        );
    }

    return null;
}
