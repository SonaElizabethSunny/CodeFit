import express from "express";
import {
  runCode,
  submitCode,
  getSupportedLanguages,
  healthCheck
} from "../controllers/simpleCodeController.js";
import { protectCandidate } from "../middleware/authMiddleware.js";

const router = express.Router();

// Run code (test execution)
router.post("/run", protectCandidate, runCode);

// Submit code for evaluation
router.post("/submit", protectCandidate, submitCode);

// Get supported languages
router.get("/languages", getSupportedLanguages);

// Health check
router.get("/health", healthCheck);

export default router;
