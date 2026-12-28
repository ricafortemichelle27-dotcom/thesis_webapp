import {
    createEventAdmin,
    deleteEventAdminById,
    getAllEventAdmins,
    getEventAdminById,
    updateEventAdminById,
} from "../../models/userModel.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { sendTemporaryPasswordEmail } from "../../utils/mailer/authMailer.js";
import { generateTemporaryPassword, hashPassword } from "../../utils/passwordUtils.js";
import { parseAdminId, validateEventAdminFields } from "./eventAdminValidation.js";

/** Create an Event Admin account, generate a temporary password, and email credentials. */
export const createEventAdminAccount = async (req, res) => {
    try {
        const validation = validateEventAdminFields(req.body || {});
        if (validation.error) {
            return res.status(400).json({ message: validation.error });
        }

        const { fullname, email, organization } = validation.data;
        const temporaryPassword = generateTemporaryPassword();
        const passwordHash = await hashPassword(temporaryPassword);

        const id = await createEventAdmin({
            fullname,
            email,
            password: passwordHash,
            organization,
        });

        publishLiveUpdate("users", { action: "created", entityId: id });

        const createdAdmin = {
            id,
            fullname,
            email,
            organization,
            status: "active",
            assigned_events_count: 0,
        };

        try {
            await sendTemporaryPasswordEmail(email, fullname, temporaryPassword);
        } catch {
            const smtpIssueText =
                process.env.SMTP_USER && process.env.SMTP_PASSWORD
                    ? "Event Admin account was created, but the temporary-password email could not be sent. Gmail rejected the SMTP credentials or the App Password. Check that the App Password is the exact 16-character Gmail value with no spaces, then update the backend .env and retry."
                    : "Event Admin account was created, but the temporary-password email could not be sent because Gmail SMTP is not configured. Add SMTP_USER and SMTP_PASSWORD to backend/.env, then restart the backend.";

            console.error("Event Admin email error: SMTP send failed.");

            return res.status(201).json({
                message: smtpIssueText,
                emailSent: false,
                eventAdmin: createdAdmin,
            });
        }

        return res.status(201).json({
            message: "Event Admin created and temporary password sent.",
            emailSent: true,
            eventAdmin: createdAdmin,
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "An account with that email already exists.",
            });
        }

        console.error("Create Event Admin error:", error);
        return res.status(500).json({ message: "Failed to create Event Admin." });
    }
};

/** Retrieve all Event Admin accounts. */
export const getEventAdmins = async (req, res) => {
    try {
        const eventAdmins = await getAllEventAdmins();
        return res.status(200).json({ eventAdmins });
    } catch (error) {
        console.error("Get Event Admins error:", error);
        return res.status(500).json({ message: "Failed to retrieve Event Admins." });
    }
};

/** Retrieve a single Event Admin account by ID. */
export const getEventAdmin = async (req, res) => {
    try {
        const eventAdmin = await getEventAdminById(req.params.id);
        if (!eventAdmin) {
            return res.status(404).json({ message: "Event Admin not found." });
        }

        return res.status(200).json({ eventAdmin });
    } catch (error) {
        console.error("Get Event Admin error:", error);
        return res.status(500).json({ message: "Failed to retrieve Event Admin." });
    }
};

/** Update profile fields on an existing Event Admin account. */
export const updateEventAdminAccount = async (req, res) => {
    try {
        const numericId = parseAdminId(req.params.id);
        if (!numericId) {
            return res.status(400).json({ message: "A valid Event Admin ID is required." });
        }

        const existingAdmin = await getEventAdminById(numericId);
        if (!existingAdmin) {
            return res.status(404).json({ message: "Event Admin not found." });
        }

        const validation = validateEventAdminFields({
            fullname: typeof req.body?.fullname === "string" ? req.body.fullname : existingAdmin.fullname,
            email: typeof req.body?.email === "string" ? req.body.email : existingAdmin.email,
            organization:
                typeof req.body?.organization === "string"
                    ? req.body.organization
                    : existingAdmin.organization,
        });
        if (validation.error) {
            return res.status(400).json({ message: validation.error });
        }

        await updateEventAdminById(numericId, validation.data);
        const updatedAdmin = await getEventAdminById(numericId);

        publishLiveUpdate("users", { action: "updated", entityId: numericId });

        return res.status(200).json({
            message: "Event Admin updated successfully.",
            eventAdmin: updatedAdmin,
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "An account with that email already exists.",
            });
        }

        console.error("Update Event Admin error:", error);
        return res.status(500).json({ message: "Failed to update Event Admin." });
    }
};

/** Delete an Event Admin account when it has no assigned events. */
export const deactivateEventAdminAccount = async (req, res) => {
    try {
        const numericId = parseAdminId(req.params.id);
        if (!numericId) {
            return res.status(400).json({ message: "A valid Event Admin ID is required." });
        }

        const eventAdmin = await getEventAdminById(numericId);
        if (!eventAdmin) {
            return res.status(404).json({ message: "Event Admin not found." });
        }

        const wasDeleted = await deleteEventAdminById(numericId);
        if (!wasDeleted) {
            return res.status(404).json({ message: "Event Admin not found." });
        }

        publishLiveUpdate("users", { action: "deleted", entityId: numericId });

        return res.status(200).json({
            message: "Event Admin deleted successfully.",
            eventAdminId: numericId,
        });
    } catch (error) {
        if (error.code === "ADMIN_HAS_EVENTS") {
            return res.status(409).json({ message: error.message });
        }

        console.error("Delete Event Admin error:", error);
        return res.status(500).json({ message: "Failed to delete Event Admin." });
    }
};
