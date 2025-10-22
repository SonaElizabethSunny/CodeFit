import express from "express";
import { 
  createTest, 
  getRecruiterTests,
  getRecruiterTestById,
  updateTest,
  getTestById,
  submitTestAnswers,
  getTestResults,
  assignTestToCandidates,
  getCandidateTests,
  getAvailableTests,
  getCandidateTestHistory,
  deleteTest
} from "../controllers/testController.js";
import { protectRecruiter, protectCandidate } from "../middleware/authMiddleware.js";

const router = express.Router();

// Recruiter routes
router.post("/", protectRecruiter, createTest); // Create test
router.get("/recruiter/my-tests", protectRecruiter, getRecruiterTests); // Get recruiter's tests
router.get("/recruiter/:testId", protectRecruiter, getRecruiterTestById); // Get single test for editing
router.put("/:testId", protectRecruiter, updateTest); // Update test
router.delete("/:testId", protectRecruiter, deleteTest); // Delete test
router.get("/:testId/results", protectRecruiter, getTestResults); // Get test results
router.post("/:testId/assign", protectRecruiter, assignTestToCandidates); // Assign test to candidates

// Candidate routes (specific routes first, then parameterized routes)
router.get("/candidate/available", protectCandidate, getAvailableTests); // Get available tests for candidates
router.get("/candidate/my-tests", protectCandidate, getCandidateTests); // Get candidate's assigned tests
router.get("/candidate/history", protectCandidate, getCandidateTestHistory); // Get candidate's completed test history
router.post("/:testId/submit", protectCandidate, submitTestAnswers); // Submit test answers
router.get("/:id", protectCandidate, getTestById); // Get test details for taking

export default router;
