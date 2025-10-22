import express from "express";
const router = express.Router();
import { loginRecruiter, registerRecruiter } from "../controllers/recruiterController.js";
import { protectRecruiter } from "../middleware/authMiddleware.js";
import { createJob, getJobs, getJobById } from "../controllers/jobController.js";
import Candidate from "../models/Candidate.js";
import Application from "../models/Application.js";

router.post("/register", registerRecruiter);  // ✅ add this before login
router.post("/login", loginRecruiter);

// Recruiter: create a job
router.post("/jobs", protectRecruiter, createJob);

// Recruiter: view all jobs (optional)
router.get("/jobs", protectRecruiter, getJobs);

// Recruiter: view a single job
router.get("/jobs/:id", protectRecruiter, getJobById);

// Update candidate shortlist status
router.patch("/candidates/:candidateId/shortlist", protectRecruiter, async (req, res) => {
  try {
    const { candidateId } = req.params;
    const { shortlisted } = req.body;

    console.log(`🎯 Updating shortlist status for candidate ${candidateId} to ${shortlisted}`);

    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      return res.status(404).json({ 
        success: false,
        message: "Candidate not found" 
      });
    }

    candidate.shortlisted = shortlisted;
    await candidate.save();

    // Also update all Application records for this candidate
    await Application.updateMany(
      { candidateId },
      { $set: { shortlisted } }
    );

    res.json({ 
      success: true,
      message: "Shortlist status updated successfully",
      data: { candidateId, shortlisted }
    });
  } catch (error) {
    console.error('Update shortlist error:', error);
    res.status(500).json({ 
      success: false,
      message: "Failed to update shortlist status",
      error: error.message 
    });
  }
});

export default router;
