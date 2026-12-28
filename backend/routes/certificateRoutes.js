import express from "express";

import {
    getApprovedEventList,
    getCertificates,
    getEventCertificates,
    getEventCertificateRecipientsHandler,
    sendEventCertificatesHandler,
    generateCertificateRecord
} from "../controllers/certificateController.js";

const router = express.Router();


router.get("/", getCertificates);

router.get("/events", getApprovedEventList);

router.get("/event/:eventId/recipients", getEventCertificateRecipientsHandler);

router.post("/event/:eventId/send", sendEventCertificatesHandler);

router.get("/event/:eventId", getEventCertificates);

router.post("/", generateCertificateRecord);


export default router;