import express from "express";
import uploadEventFiles from "../middleware/eventUpload.js";
import uploadEventConfiguration from "../middleware/eventConfigurationUpload.js";
import {
    createWelcomeVideoUploadSignature,
    saveEventConfiguration,
} from "../controllers/eventConfigurationController.js";
import { cacheJsonResponse } from "../utils/responseCache.js";

import {
    createEventAccount,
    getEvents,
    getEvent,
    getEligibility,
    getDashboardSummary,
    getAttendanceReports,
    getEventDocument,
    approveEvent,
    declineEvent,
    updateEvent,
    deleteEvent
} from "../controllers/eventController.js";

const router = express.Router();
router.post('/:id/welcome-video-signature', createWelcomeVideoUploadSignature);
router.put('/:id/configuration', uploadEventConfiguration, saveEventConfiguration);

// Dashboard & Attendance Reports summaries (registered before /:id)
router.get(
    "/dashboard-summary",
    cacheJsonResponse({
        ttlMs: 60_000,
        topics: ["events", "students", "attendance", "certificates", "users"],
    }),
    getDashboardSummary
);
router.get(
    "/attendance-reports",
    cacheJsonResponse({
        ttlMs: 60_000,
        topics: ["events", "students", "attendance", "users"],
    }),
    getAttendanceReports
);

// Create Event
router.post("/", uploadEventFiles, createEventAccount);

// Get all Events
router.get(
    "/",
    cacheJsonResponse({
        ttlMs: 60_000,
        topics: ["events", "students", "attendance", "certificates", "users"],
    }),
    getEvents
);

// Get one Event
router.get(
    "/:id",
    cacheJsonResponse({ ttlMs: 60_000, topics: ["events", "users"] }),
    getEvent
);

// Get Event Eligibility
router.get(
    "/:id/eligibility",
    cacheJsonResponse({ ttlMs: 60_000, topics: ["events"] }),
    getEligibility
);

// Stream Event Document PDF inline
router.get("/:id/document/:docType", getEventDocument);

// Approve event
router.put("/:id/approve", approveEvent);

// Decline event
router.put("/:id/decline", declineEvent);

// Update event
router.put("/:id", uploadEventFiles, updateEvent);

// Delete event
router.delete("/:id", deleteEvent);


export default router;
