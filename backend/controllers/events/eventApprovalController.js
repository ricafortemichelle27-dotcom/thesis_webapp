import { getEventById, updateEventById } from "../../models/eventModel.js";
import { findUserById } from "../../models/userModel.js";
import { createUnauthorizedResponse, getActorContext } from "../../utils/actorContext.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { sendEventDecisionEmail } from "../../utils/mailer/eventMailer.js";

async function notifyEventAdminOfDecision(existingEvent, decision, declineReason = null) {
    try {
        if (!existingEvent?.event_admin_id) {
            return;
        }
        const adminUser = await findUserById(existingEvent.event_admin_id);
        if (!adminUser?.email) {
            return;
        }
        await sendEventDecisionEmail({
            to: adminUser.email,
            adminName: adminUser.fullname,
            eventName: existingEvent.event_name,
            eventDate: existingEvent.event_date,
            location: existingEvent.location,
            decision,
            declineReason,
        });
    } catch (error) {
        console.error("Event decision email error:", error?.message || error);
    }
}

async function resolveSystemAdminPendingEvent(req, res, actionVerb) {
    const actorContext = await getActorContext(req);
    if (!actorContext.userId) {
        createUnauthorizedResponse(res, "A valid requesting user is required for this action.");
        return null;
    }

    if (actorContext.role !== "system_admin") {
        createUnauthorizedResponse(res, "Only System Admin can approve or decline events.");
        return null;
    }

    const existingEvent = await getEventById(req.params.id);
    if (!existingEvent) {
        res.status(404).json({ message: "Event not found." });
        return null;
    }

    if (existingEvent.status !== "pending") {
        res.status(400).json({ message: `Only pending events can be ${actionVerb}.` });
        return null;
    }

    return existingEvent;
}

/** Approve a pending event proposal (System Admin only). */
export const approveEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const existingEvent = await resolveSystemAdminPendingEvent(req, res, "approved");
        if (!existingEvent) {
            return;
        }

        const updatedRows = await updateEventById({
            id,
            event_name: existingEvent.event_name,
            is_seminar: Boolean(Number(existingEvent.is_seminar)),
            event_admin_id: existingEvent.event_admin_id,
            event_date: existingEvent.event_date,
            time_start: existingEvent.time_start,
            time_end: existingEvent.time_end,
            location: existingEvent.location,
            letter_of_approval: existingEvent.letter_of_approval,
            certificate_template: existingEvent.certificate_template,
            status: "approved",
            decline_reason: null,
        });

        if (updatedRows === 0) {
            return res.status(404).json({ message: "Event not found." });
        }

        publishLiveUpdate("events", { action: "approved", entityId: Number(id) });
        void notifyEventAdminOfDecision(existingEvent, "approved");

        return res.status(200).json({
            message: "Event approved successfully.",
            event: {
                ...existingEvent,
                status: "approved",
                decline_reason: null,
            },
        });
    } catch (error) {
        console.error("Approve event error:", error);
        return res.status(500).json({ message: "Failed to approve event." });
    }
};

/** Decline a pending event proposal with a mandatory decline reason (System Admin only). */
export const declineEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const existingEvent = await resolveSystemAdminPendingEvent(req, res, "declined");
        if (!existingEvent) {
            return;
        }

        const normalizedReason =
            typeof req.body?.decline_reason === "string"
                ? req.body.decline_reason.trim()
                : "";

        if (!normalizedReason) {
            return res.status(400).json({ message: "A decline reason is required." });
        }

        const updatedRows = await updateEventById({
            id,
            event_name: existingEvent.event_name,
            is_seminar: Boolean(Number(existingEvent.is_seminar)),
            event_admin_id: existingEvent.event_admin_id,
            event_date: existingEvent.event_date,
            time_start: existingEvent.time_start,
            time_end: existingEvent.time_end,
            location: existingEvent.location,
            letter_of_approval: existingEvent.letter_of_approval,
            certificate_template: existingEvent.certificate_template,
            status: "declined",
            decline_reason: normalizedReason,
        });

        if (updatedRows === 0) {
            return res.status(404).json({ message: "Event not found." });
        }

        publishLiveUpdate("events", { action: "declined", entityId: Number(id) });
        void notifyEventAdminOfDecision(existingEvent, "declined", normalizedReason);

        return res.status(200).json({
            message: "Event declined successfully.",
            event: {
                ...existingEvent,
                status: "declined",
                decline_reason: normalizedReason,
            },
        });
    } catch (error) {
        console.error("Decline event error:", error);
        return res.status(500).json({ message: "Failed to decline event." });
    }
};
