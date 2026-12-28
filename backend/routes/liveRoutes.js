import express from "express";
import { sseStreamHandler } from "../utils/liveEvents.js";

const router = express.Router();

router.get("/stream", sseStreamHandler);

export default router;
