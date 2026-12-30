import express from "express";
import { cacheJsonResponse } from "../utils/responseCache.js";

import {
    createStudentAccount,
    getStudents,
    getStudent,
    updateStudent,
    updateStudentStatus,
    deleteStudent
} from "../controllers/studentController.js";

const router = express.Router();

// Register a student
router.post("/", createStudentAccount);

// Get all students
router.get("/", cacheJsonResponse({ ttlMs: 60_000, topics: ["students"] }), getStudents);

// Update student status
router.put("/:id/status", updateStudentStatus);

// Get one student
router.get("/:id", cacheJsonResponse({ ttlMs: 60_000, topics: ["students"] }), getStudent);

// Update one student
router.put("/:id", updateStudent);

// Delete one student
router.delete("/:id", deleteStudent);

export default router;