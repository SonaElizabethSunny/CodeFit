import express from "express";
import { updateApplicationStage } from "../controllers/applicationcontroller.js";
import { protectRecruiter } from "../middleware/authMiddleware.js";

const router = express.Router();

// Recruiter updates candidate stage
router.put("/:applicationId", protectRecruiter, updateApplicationStage);

export default router;
