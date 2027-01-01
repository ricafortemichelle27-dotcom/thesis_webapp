import express from "express";
import { cacheJsonResponse } from "../utils/responseCache.js";
import {
    getAcademicTerm,
    saveAcademicTerm,
} from "../controllers/academicTermController.js";

const router = express.Router();

router.get(
    "/",
    cacheJsonResponse({
        ttlMs: 60_000,
        topics: ["academic-term"],
    }),
    getAcademicTerm
);

router.put("/", saveAcademicTerm);

export default router;
