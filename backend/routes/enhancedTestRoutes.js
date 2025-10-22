import express from "express";
import { 
  uploadQuestions,
  generateQuestions,
  getQuestionBank,
  createTestFromBank,
  assignTest,
  startTest,
  upload
} from "../controllers/enhancedTestController.js";
import {
  executeCode,
  submitCode,
  getSupportedLanguages,
  healthCheck,
  codeExecutionLimiter
} from "../controllers/codeExecutionController.js";
import {
  submitTest,
  getCandidateTestResult,
  getDetailedTestResults,
  manualGradeQuestion,
  getCandidateAssignedTests
} from "../controllers/testSubmissionController.js";
import { protectRecruiter, protectCandidate } from "../middleware/authMiddleware.js";

const router = express.Router();

// File upload routes (Recruiter only)
router.post("/upload", protectRecruiter, upload.single('questionFile'), uploadQuestions);

// AI generation routes (Recruiter only)
router.post("/generate", protectRecruiter, generateQuestions);

// Question bank routes
router.get("/question-bank", protectRecruiter, getQuestionBank);
router.post("/from-bank", protectRecruiter, createTestFromBank);

// Test assignment routes (Recruiter only)
router.post("/assign", protectRecruiter, assignTest);

// Test taking routes (Candidate only)
router.post("/:testId/start", protectCandidate, startTest);

// Code execution routes
router.post("/exec", codeExecutionLimiter, executeCode);
router.post("/submit-code", protectCandidate, submitCode);
router.get("/languages", getSupportedLanguages);
router.get("/exec/health", healthCheck);

// Test submission routes
router.post("/submit", protectCandidate, submitTest);
router.get("/:testId/result", protectCandidate, getCandidateTestResult);
router.get("/candidate/assigned", protectCandidate, getCandidateAssignedTests);

// Recruiter result management
router.get("/:testId/results", protectRecruiter, getDetailedTestResults);
router.post("/results/:resultId/questions/:questionId/grade", protectRecruiter, manualGradeQuestion);

export default router;
