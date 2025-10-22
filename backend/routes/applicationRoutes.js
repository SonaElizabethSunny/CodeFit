import express from "express";
import {
  applyJob,
  getCandidateApplications,
  step1Application,
  step2Application,
  step3Application,
  submitApplication,
  updateApplicationStage,
} from "../controllers/applicationcontroller.js";
import { protectCandidate } from "../middleware/authMiddleware.js";

const router = express.Router();

// Candidate applies for a job
router.post("/apply", protectCandidate, applyJob);

// Get all applications of logged-in candidate
router.get("/", protectCandidate, getCandidateApplications);

// Multi-step application process
router.post("/step1/:jobId", protectCandidate, step1Application);
router.post("/step2/:jobId", protectCandidate, step2Application);
router.post("/step3/:jobId", protectCandidate, step3Application);
router.post("/submit/:jobId", protectCandidate, submitApplication);

// Update application stage (used by recruiter/admin)
router.put("/stage", protectCandidate, updateApplicationStage);

export default router;
