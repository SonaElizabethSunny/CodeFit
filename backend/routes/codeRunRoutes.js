import express from "express";
import {
  runCode,
  submitCode,
  runCustomInput
} from "../controllers/codeRunController.js";
import { protectCandidate } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * Run code against sample test cases (before submission)
 * POST /api/code-run/run
 * Body: { sessionToken, questionId, code, language }
 */
router.post("/run", protectCandidate, runCode);

/**
 * Submit code for final evaluation (all test cases including hidden)
 * POST /api/code-run/submit
 * Body: { sessionToken, questionId, code, language }
 */
router.post("/submit", protectCandidate, submitCode);

/**
 * Run code with custom input
 * POST /api/code-run/custom
 * Body: { sessionToken, questionId, code, language, customInput }
 */
router.post("/custom", protectCandidate, runCustomInput);

// Health check
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Code Run Routes are working",
    endpoints: {
      run: "POST /api/code-run/run - Run code against sample test cases",
      submit: "POST /api/code-run/submit - Submit code for final evaluation",
      custom: "POST /api/code-run/custom - Run code with custom input"
    }
  });
});

export default router;
