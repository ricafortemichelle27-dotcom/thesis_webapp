import fs from "fs";
import path from "path";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import db from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import kioskRoutes from "./routes/kioskRoutes.js";
import kioskSyncRoutes from "./routes/kioskSyncRoutes.js";
import certificateRoutes from "./routes/certificateRoutes.js";
import liveRoutes from "./routes/liveRoutes.js";
import academicTermRoutes from "./routes/academicTermRoutes.js";
import { startAutoCertificateDeliveryWorker } from "./services/certificates/certificateDeliveryService.js";
import { startAcademicTermCleanupWorker } from "./services/academicTerm/academicTermService.js";

const backendDir = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(backendDir, ".env");
dotenv.config({ path: envPath });

const uploadsDir = path.join(backendDir, "uploads");
const adminDistDir = path.resolve(backendDir, "..", "admin", "dist");
const adminIndexPath = path.join(adminDistDir, "index.html");
const hasAdminBuild = fs.existsSync(adminIndexPath);

const app = express();
app.set("trust proxy", 1);

const configuredOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const DESKTOP_ORIGINS = [
    "http://tauri.localhost",
    "https://tauri.localhost",
    "tauri://localhost",
];

const allowedOrigins = configuredOrigins.length > 0
    ? [...new Set([...configuredOrigins, ...DESKTOP_ORIGINS])]
    : [];

app.use(cors({
    origin: allowedOrigins.length > 0
        ? (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
                return;
            }

            callback(new Error("Origin is not allowed by CORS."));
        }
        : true,
    credentials: true,
}));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/kiosk", kioskRoutes);
app.use("/api/kiosk-sync", kioskSyncRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/live", liveRoutes);
app.use("/api/academic-term", academicTermRoutes);
app.use("/uploads", express.static(uploadsDir));

app.use((error, req, res, next) => {
    if (error?.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
            message: "Each PDF file must be 10 MB or smaller."
        });
    }

    if (error?.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({
            message: "Only Letter of Approval and Certificate Template PDF files are allowed."
        });
    }

    return next(error);
});

app.get("/api/health", (req, res) => {
    res.json({
        ok: true,
        message: "Thesis backend is running"
    });
});

app.get("/api/test-db", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT 1 AS result");

        res.json({
            message: "MySQL connection successful",
            result: rows[0]
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "MySQL connection failed",
            error: error.message
        });
    }
});

if (hasAdminBuild) {
    app.use(express.static(adminDistDir, { index: false }));

    app.use((req, res, next) => {
        if (
            req.method !== "GET" ||
            req.path.startsWith("/api") ||
            req.path.startsWith("/uploads")
        ) {
            return next();
        }
        res.set("Cache-Control", "no-cache");
        return res.sendFile(adminIndexPath);
    });
} else {
    app.get("/", (req, res) => {
        res.json({
            message: "Thesis backend is running"
        });
    });
}

const HOST = process.env.HOST || "0.0.0.0";
const PORT = process.env.PORT || 5000;

app.listen(PORT, HOST, () => {
    console.log(`Backend server running on http://${HOST}:${PORT}`);
    if (hasAdminBuild) {
        console.log(`Serving admin build from ${adminDistDir}`);
    }
    startAutoCertificateDeliveryWorker();
    startAcademicTermCleanupWorker();
});
