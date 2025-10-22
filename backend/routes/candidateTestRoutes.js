import express from "express";
import {
  getAssignedTests,
  startTest,
  autoSaveTest,
  getSubmission,
  getTestHistory
} from "../controllers/candidateTestController.js";
import { protectCandidate } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get all assigned tests for candidate
router.get("/assigned", protectCandidate, getAssignedTests);

// Start a specific test
router.post("/start/:testId", protectCandidate, startTest);

// Auto-save test progress
router.post("/autosave/:submissionId", protectCandidate, autoSaveTest);

// Get submission details
router.get("/submission/:submissionId", protectCandidate, getSubmission);

// Get candidate's test history
router.get("/history", protectCandidate, getTestHistory);

// Health check
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Candidate Test Routes are working",
    endpoints: {
      assigned: "GET /api/candidate-tests/assigned",
      start: "POST /api/candidate-tests/start/:testId",
      autosave: "POST /api/candidate-tests/autosave/:submissionId",
      submission: "GET /api/candidate-tests/submission/:submissionId",
      history: "GET /api/candidate-tests/history"
    }
  });
});

export default router;
