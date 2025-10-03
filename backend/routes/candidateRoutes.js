import express from "express";
import { registerCandidate, loginCandidate, getCandidateProfile, updateCandidateProfile } from "../controllers/candidateController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.post("/register", registerCandidate);
router.post("/login", loginCandidate);

// Protected routes
router.get("/profile", protect, getCandidateProfile);
router.put("/profile", protect, updateCandidateProfile);

export default router;
