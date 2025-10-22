import express from "express";
import { 
  fetchGithubScore, 
  analyzeGithubProfile, 
  runGithubShortlist,
  getShortlistResults,
  exportShortlistCSV
} from "../controllers/githubController.js";
import { protectRecruiter, protectCandidate } from "../middleware/authMiddleware.js";

const router = express.Router();

// Analyze GitHub profile with AI (for candidates)
router.post("/analyze", protectCandidate, analyzeGithubProfile);

// Get GitHub score for candidate (for recruiters)
router.get("/score/:candidateId", protectRecruiter, fetchGithubScore);

// Run GitHub-based shortlisting (for recruiters)
router.post("/shortlist", protectRecruiter, runGithubShortlist);

// Get shortlist results for a job (for recruiters)
router.get("/shortlist/:jobId", protectRecruiter, getShortlistResults);

// Export shortlist to CSV (for recruiters)
router.get("/shortlist/:jobId/export", protectRecruiter, exportShortlistCSV);

export default router;
