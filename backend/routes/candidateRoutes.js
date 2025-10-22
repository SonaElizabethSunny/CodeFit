import express from "express";
const router = express.Router();
import { loginCandidate, registerCandidate } from "../controllers/candidateController.js";

import { protectCandidate } from "../middleware/authMiddleware.js";
import {
  applyJob,
  getCandidateApplications,
  getCandidateApplicationById,
  step1Application,
  step2Application,
  step3Application,
  submitApplication,
  updateApplicationStage,
  deleteApplication
} from "../controllers/applicationcontroller.js";
router.post("/register", registerCandidate);  // ✅ add this before login
router.post("/login", loginCandidate);

// Candidate: apply for a job
router.post("/apply", protectCandidate, applyJob);

// Candidate: get all applications
router.get("/applications", protectCandidate, getCandidateApplications);

// Candidate: get specific application details
router.get("/applications/:applicationId", protectCandidate, getCandidateApplicationById);

// Multi-step application process
router.post("/applications/:jobId/step1", protectCandidate, step1Application);
router.post("/applications/:jobId/step2", protectCandidate, step2Application);
router.post("/applications/:jobId/step3", protectCandidate, step3Application);
router.post("/applications/:jobId/submit", protectCandidate, submitApplication);

// Update stage (for testing or recruiter-triggered progress)
router.put("/applications/stage", protectCandidate, updateApplicationStage);

// Delete application (Candidate only)
router.delete("/applications/:applicationId", protectCandidate, deleteApplication);

export default router;
