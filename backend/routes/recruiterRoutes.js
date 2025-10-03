import express from "express";
import { registerRecruiter, loginRecruiter, postJob, getRecruiterJobs } from "../controllers/recruiterController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.post("/register", registerRecruiter);
router.post("/login", loginRecruiter);

// Protected routes
router.post("/jobs", protect, postJob);
router.get("/jobs", protect, getRecruiterJobs);

export default router;
