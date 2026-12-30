import express from "express";
import { cacheJsonResponse } from "../utils/responseCache.js";

import {
    getEventAdmins,
    getEventAdmin,
    createEventAdminAccount,
    updateEventAdminAccount,
    updateEventAdminStatusAccount,
    assignEventsToAdmin,
    deactivateEventAdminAccount
} from "../controllers/userController.js";

const router = express.Router();

// Get all Event Admins
router.get(
    "/event-admins",
    cacheJsonResponse({ ttlMs: 60_000, topics: ["users", "events"] }),
    getEventAdmins
);

// Create an Event Admin
router.post("/event-admins", createEventAdminAccount);

// Update an Event Admin
router.put("/event-admins/:id", updateEventAdminAccount);

// Toggle or update Event Admin status
router.put("/event-admins/:id/status", updateEventAdminStatusAccount);

// Assign events to an Event Admin
router.put("/event-admins/:id/assign-events", assignEventsToAdmin);

// Delete an Event Admin
router.delete("/event-admins/:id", deactivateEventAdminAccount);

// Get one Event Admin
router.get(
    "/event-admins/:id",
    cacheJsonResponse({ ttlMs: 60_000, topics: ["users", "events"] }),
    getEventAdmin
);

export default router;