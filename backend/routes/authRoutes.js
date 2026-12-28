import express from "express";
import { login, changePassword, forgotPassword, getUserSettings, updateUserSettings } from "../controllers/authController.js";

const router = express.Router();

router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.put("/change-password", changePassword);
router.get("/settings", getUserSettings);
router.put("/settings", updateUserSettings);

export default router;