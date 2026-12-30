import express from "express";
import { cacheJsonResponse } from "../utils/responseCache.js";

import {
    getApprovedEventList,
    getCertificates,
    getEventCertificates,
    getEventCertificateRecipientsHandler,
    sendEventCertificatesHandler,
    generateCertificateRecord
} from "../controllers/certificateController.js";

const router = express.Router();


router.get(
    "/",
    cacheJsonResponse({
        ttlMs: 60_000,
        topics: ["events", "certificates", "attendance", "users"],
    }),
    getCertificates
);

router.get(
    "/events",
    cacheJsonResponse({
        ttlMs: 60_000,
        topics: ["events", "certificates", "attendance", "users"],
    }),
    getApprovedEventList
);

router.get(
    "/event/:eventId/recipients",
    cacheJsonResponse({
        ttlMs: 30_000,
        topics: ["events", "certificates", "attendance", "students"],
    }),
    getEventCertificateRecipientsHandler
);

router.post("/event/:eventId/send", sendEventCertificatesHandler);

router.get(
    "/event/:eventId",
    cacheJsonResponse({
        ttlMs: 60_000,
        topics: ["events", "certificates", "attendance", "users"],
    }),
    getEventCertificates
);

router.post("/", generateCertificateRecord);


export default router;