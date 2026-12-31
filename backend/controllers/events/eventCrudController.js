import db from "../../config/db.js";
import {
    createEvent,
    createEventEligibility,
    deleteEventById,
    deleteEventEligibilityByEventId,
    getAllEvents,
    getEventById,
    getEventEligibility,
    updateEventById,
} from "../../models/eventModel.js";
import {
    createUnauthorizedResponse,
    getActorContext,
    getRequestingUserId,
    getUserRoleById,
} from "../../utils/actorContext.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { cleanupUploadedAssets, uploadEventFilesToCloudinary } from "./eventAssets.js";
import {
    ensureEventAdminCanMutate,
    parseUpdateEligibility,
    validateEventTimeRange,
} from "./eventValidation.js";

function parseIsSeminarFlag(value, fallback = false) {
    if (value === undefined || value === null || value === "") {
        return Boolean(fallback);
    }
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value === 1;
    const normalized = String(value).trim().toLowerCase();
    if (["1", "true", "yes", "on"].includes(normalized)) return true;
    if (["0", "false", "no", "off"].includes(normalized)) return false;
    return Boolean(fallback);
}

/** Create a new event proposal with eligibility rules and uploaded PDFs. */
export const createEventAccount = async (req, res) => {
    let uploadedAssets = [];

    try {
        const {
            event_name,
            is_seminar,
            event_admin_id,
            event_date,
            time_start,
            time_end,
            location,
            eligibility,
        } = req.body;

        const isSeminar = parseIsSeminarFlag(is_seminar, false);

        const requestingUserId = getRequestingUserId(req);
        const requestingUserRole = await getUserRoleById(requestingUserId);
        const resolvedEventAdminId =
            requestingUserRole === "event_admin" ? requestingUserId : event_admin_id;

        const letterOfApprovalFile = req.files?.letter_of_approval?.[0];
        const certificateTemplateFile = isSeminar
            ? req.files?.certificate_template?.[0]
            : null;

        let parsedEligibility = eligibility;
        if (typeof parsedEligibility === "string") {
            try {
                parsedEligibility = JSON.parse(parsedEligibility);
            } catch {
                return res.status(400).json({ message: "Eligibility must be valid JSON." });
            }
        }

        if (
            !event_name ||
            !resolvedEventAdminId ||
            !event_date ||
            !time_start ||
            !time_end ||
            !location ||
            !letterOfApprovalFile ||
            (isSeminar && !certificateTemplateFile)
        ) {
            return res.status(400).json({
                message: isSeminar
                    ? "Event name, Event Admin, date, start time, end time, Letter of Approval, and Certificate Template are required for seminar events."
                    : "Event name, Event Admin, date, start time, end time, location, and Letter of Approval are required.",
            });
        }

        if (!Array.isArray(parsedEligibility) || parsedEligibility.length === 0) {
            return res.status(400).json({
                message: "At least one event eligibility rule is required.",
            });
        }

        if (parsedEligibility.some((rule) => !rule.department)) {
            return res.status(400).json({
                message: "Every eligibility rule must have a department.",
            });
        }

        const [adminRows] = await db.query(
            `SELECT id, fullname
             FROM users
             WHERE id = ?
             AND role IN ('event_admin', 'system_admin')`,
            [resolvedEventAdminId]
        );

        if (adminRows.length === 0) {
            return res.status(400).json({ message: "The selected Event Admin does not exist." });
        }

        const normalizedEventName = typeof event_name === "string" ? event_name.trim() : "";
        const normalizedDate = typeof event_date === "string" ? event_date.trim() : "";
        const normalizedStart = typeof time_start === "string" ? time_start.trim() : "";
        const normalizedEnd = typeof time_end === "string" ? time_end.trim() : "";
        const normalizedLocation = typeof location === "string" ? location.trim() : "";

        if (
            !normalizedEventName ||
            !normalizedDate ||
            !normalizedStart ||
            !normalizedEnd ||
            !normalizedLocation
        ) {
            return res.status(400).json({
                message: "Event name, date, start time, and end time cannot be empty.",
            });
        }

        const timeRangeError = validateEventTimeRange(normalizedStart, normalizedEnd);
        if (timeRangeError) {
            return res.status(400).json({ message: timeRangeError });
        }

        const filesToUpload = isSeminar
            ? req.files
            : { letter_of_approval: req.files?.letter_of_approval };
        const uploadedFilesResult = await uploadEventFilesToCloudinary(filesToUpload);
        uploadedAssets = uploadedFilesResult.uploadedAssets;
        const uploadedFiles = uploadedFilesResult.uploadedFiles;

        const eventId = await createEvent({
            event_name: normalizedEventName,
            is_seminar: isSeminar,
            event_admin_id: resolvedEventAdminId,
            event_date: normalizedDate,
            time_start: normalizedStart,
            time_end: normalizedEnd,
            location: normalizedLocation,
            letter_of_approval: uploadedFiles.letter_of_approval,
            certificate_template: isSeminar ? uploadedFiles.certificate_template : null,
            status: "pending",
        });

        for (const rule of parsedEligibility) {
            await createEventEligibility({
                event_id: eventId,
                department: typeof rule.department === "string" ? rule.department.trim() : "",
                major_program:
                    typeof rule.major_program === "string" ? rule.major_program.trim() : null,
                year_level: typeof rule.year_level === "string" ? rule.year_level.trim() : null,
            });
        }

        publishLiveUpdate("events", { action: "created", entityId: eventId });

        return res.status(201).json({
            message: "Event created successfully.",
            event: {
                id: eventId,
                event_name: normalizedEventName,
                is_seminar: isSeminar ? 1 : 0,
                event_admin_id: resolvedEventAdminId,
                event_admin_name: adminRows[0].fullname,
                event_date: normalizedDate,
                time_start: normalizedStart,
                time_end: normalizedEnd,
                location: normalizedLocation,
                status: "pending",
                decline_reason: null,
                eligibility: parsedEligibility,
                letter_of_approval: uploadedFiles.letter_of_approval,
                certificate_template: isSeminar ? uploadedFiles.certificate_template : null,
            },
        });
    } catch (error) {
        await cleanupUploadedAssets(uploadedAssets);
        console.error("Create event error:", error);
        return res.status(500).json({ message: "Failed to create event." });
    }
};

/** Retrieve all events with computed attendee/certificate counts. */
export const getEvents = async (req, res) => {
    try {
        const events = await getAllEvents();
        return res.status(200).json({ events });
    } catch (error) {
        console.error("Get events error:", error);
        return res.status(500).json({ message: "Failed to retrieve events." });
    }
};

/** Retrieve a single event with eligibility rules and speakers. */
export const getEvent = async (req, res) => {
    try {
        const event = await getEventById(req.params.id);
        if (!event) {
            return res.status(404).json({ message: "Event not found." });
        }

        return res.status(200).json({ event });
    } catch (error) {
        console.error("Get event error:", error);
        return res.status(500).json({ message: "Failed to retrieve event." });
    }
};

/** Retrieve eligibility rules configured for a specific event. */
export const getEligibility = async (req, res) => {
    try {
        const eligibility = await getEventEligibility(req.params.id);
        return res.status(200).json({ eligibility });
    } catch (error) {
        console.error("Get event eligibility error:", error);
        return res.status(500).json({ message: "Failed to retrieve event eligibility." });
    }
};

/** Update event metadata, files, and eligibility rules according to actor role permissions. */
export const updateEvent = async (req, res) => {
    let uploadedAssets = [];

    try {
        const { id } = req.params;
        const {
            event_name,
            is_seminar,
            event_admin_id,
            event_date,
            time_start,
            time_end,
            location,
            letter_of_approval,
            certificate_template,
            status,
            decline_reason,
        } = req.body;

        const existingEvent = await getEventById(id);
        if (!existingEvent) {
            return res.status(404).json({ message: "Event not found." });
        }

        const isSeminar = parseIsSeminarFlag(is_seminar, Boolean(Number(existingEvent.is_seminar)));

        const eligibilityResult = parseUpdateEligibility(req.body.eligibility);
        if (eligibilityResult.errorMessage) {
            return res
                .status(eligibilityResult.errorStatus)
                .json({ message: eligibilityResult.errorMessage });
        }

        const actorContext = await getActorContext(req);
        if (!actorContext.userId) {
            return createUnauthorizedResponse(
                res,
                "A valid requesting user is required for this action."
            );
        }

        const isSystemAdmin = actorContext.role === "system_admin";
        if (!isSystemAdmin) {
            const authError = ensureEventAdminCanMutate(res, actorContext, existingEvent);
            if (authError) {
                return authError;
            }
        }

        const resolvedTimeStart =
            (typeof time_start === "string" && time_start.trim()) || existingEvent.time_start;
        const resolvedTimeEnd =
            (typeof time_end === "string" && time_end.trim()) || existingEvent.time_end;

        const timeRangeError = validateEventTimeRange(resolvedTimeStart, resolvedTimeEnd);
        if (timeRangeError) {
            return res.status(400).json({ message: timeRangeError });
        }

        const filesToUpload = isSeminar
            ? req.files
            : { letter_of_approval: req.files?.letter_of_approval };
        const uploadedFilesResult = await uploadEventFilesToCloudinary(filesToUpload);
        uploadedAssets = uploadedFilesResult.uploadedAssets;
        const uploadedFiles = uploadedFilesResult.uploadedFiles;

        const resolvedCertificateTemplate = isSeminar
            ? uploadedFiles.certificate_template ||
              (certificate_template !== undefined
                  ? certificate_template || null
                  : existingEvent.certificate_template)
            : null;

        if (isSeminar && !resolvedCertificateTemplate) {
            await cleanupUploadedAssets(uploadedAssets);
            return res.status(400).json({
                message: "A Certificate Template PDF is required for seminar events.",
            });
        }

        const updatedRows = await updateEventById({
            eligibility: eligibilityResult.eligibility,
            id,
            event_name: event_name || existingEvent.event_name,
            is_seminar: isSeminar,
            event_admin_id: isSystemAdmin
                ? event_admin_id || existingEvent.event_admin_id
                : existingEvent.event_admin_id,
            event_date: event_date || existingEvent.event_date,
            time_start: resolvedTimeStart,
            time_end: resolvedTimeEnd,
            location: location !== undefined ? location : existingEvent.location,
            letter_of_approval:
                uploadedFiles.letter_of_approval ||
                (letter_of_approval !== undefined
                    ? letter_of_approval
                    : existingEvent.letter_of_approval),
            certificate_template: resolvedCertificateTemplate,
            status: isSystemAdmin ? status || existingEvent.status : "pending",
            decline_reason: isSystemAdmin
                ? decline_reason !== undefined
                    ? decline_reason
                    : existingEvent.decline_reason
                : null,
        });

        if (updatedRows === 0) {
            await cleanupUploadedAssets(uploadedAssets);
            return res.status(404).json({ message: "Event not found." });
        }

        publishLiveUpdate("events", { action: "updated", entityId: Number(id) });

        return res.status(200).json({
            message: isSystemAdmin
                ? "Event updated successfully."
                : "Event updated successfully. The event has been resubmitted for approval.",
        });
    } catch (error) {
        await cleanupUploadedAssets(uploadedAssets);
        console.error("Update event error:", error);
        return res.status(500).json({ message: "Failed to update event." });
    }
};

/** Delete an event and its eligibility rules after role/ownership authorization. */
export const deleteEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const existingEvent = await getEventById(id);
        if (!existingEvent) {
            return res.status(404).json({ message: "Event not found." });
        }

        const actorContext = await getActorContext(req);
        if (!actorContext.userId) {
            return createUnauthorizedResponse(
                res,
                "A valid requesting user is required for this action."
            );
        }

        if (actorContext.role !== "system_admin") {
            const authError = ensureEventAdminCanMutate(res, actorContext, existingEvent);
            if (authError) {
                return authError;
            }
        }

        await deleteEventEligibilityByEventId(id);
        const deletedRows = await deleteEventById(id);
        if (deletedRows === 0) {
            return res.status(404).json({ message: "Event not found." });
        }

        publishLiveUpdate("events", { action: "deleted", entityId: Number(id) });
        return res.status(200).json({ message: "Event deleted successfully." });
    } catch (error) {
        console.error("Delete event error:", error);
        return res.status(500).json({ message: "Failed to delete event." });
    }
};
