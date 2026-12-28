import {
    assignEventsToEventAdmin,
    getEventAdminById,
    updateEventAdminStatusById,
} from "../../models/userModel.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { parseAdminId } from "./eventAdminValidation.js";

/** Toggle or explicitly set active/inactive status for an Event Admin account. */
export const updateEventAdminStatusAccount = async (req, res) => {
    try {
        const numericId = parseAdminId(req.params.id);
        if (!numericId) {
            return res.status(400).json({ message: "A valid Event Admin ID is required." });
        }

        const existingAdmin = await getEventAdminById(numericId);
        if (!existingAdmin) {
            return res.status(404).json({ message: "Event Admin not found." });
        }

        const requestedStatus =
            typeof req.body?.status === "string" ? req.body.status.trim().toLowerCase() : "";

        const nextStatus = ["active", "inactive"].includes(requestedStatus)
            ? requestedStatus
            : existingAdmin.status === "active"
              ? "inactive"
              : "active";

        await updateEventAdminStatusById(numericId, nextStatus);
        const updatedAdmin = await getEventAdminById(numericId);

        publishLiveUpdate("users", {
            action: "status-updated",
            entityId: numericId,
            status: nextStatus,
        });

        return res.status(200).json({
            message: `Event Admin status updated to ${nextStatus}.`,
            eventAdmin: updatedAdmin,
        });
    } catch (error) {
        console.error("Update Event Admin status error:", error);
        return res.status(500).json({ message: "Failed to update Event Admin status." });
    }
};

/** Reassign one or more events to an Event Admin account. */
export const assignEventsToAdmin = async (req, res) => {
    try {
        const numericId = parseAdminId(req.params.id);
        if (!numericId) {
            return res.status(400).json({ message: "A valid Event Admin ID is required." });
        }

        const existingAdmin = await getEventAdminById(numericId);
        if (!existingAdmin) {
            return res.status(404).json({ message: "Event Admin not found." });
        }

        const rawIds = Array.isArray(req.body?.eventIds) ? req.body.eventIds : [];
        const eventIds = [
            ...new Set(rawIds.map(Number).filter((value) => Number.isInteger(value) && value > 0)),
        ];

        if (eventIds.length === 0) {
            return res.status(400).json({
                message: "Select at least one valid event to assign.",
            });
        }

        await assignEventsToEventAdmin(numericId, eventIds);
        const updatedAdmin = await getEventAdminById(numericId);

        publishLiveUpdate("users", { action: "assigned", entityId: numericId });
        publishLiveUpdate("events", {
            action: "assigned",
            entityId: numericId,
            eventIds,
        });

        return res.status(200).json({
            message: "Events assigned successfully.",
            eventAdmin: updatedAdmin,
        });
    } catch (error) {
        console.error("Assign events to admin error:", error);
        return res.status(500).json({
            message: "Failed to assign events to Event Admin.",
        });
    }
};
