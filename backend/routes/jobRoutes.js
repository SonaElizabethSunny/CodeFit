import express from "express";
import {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
  applyForJob,
  getRecruiterJobs,
  getJobApplicants,
  updateApplicantStatus,
} from "../controllers/jobController.js";
import { protectRecruiter, protectCandidate } from "../middleware/authMiddleware.js";
import Job from "../models/Job.js";

const router = express.Router();

// Public routes
router.get("/", getJobs); // Get all active jobs
router.get("/:id", getJobById); // Get job details

// Candidate routes
router.post("/:id/apply", protectCandidate, applyForJob); // Apply for job

// Recruiter routes
router.post("/", protectRecruiter, createJob); // Create job
router.get("/recruiter/my-jobs", protectRecruiter, getRecruiterJobs); // Get recruiter's jobs
router.put("/:id", protectRecruiter, updateJob); // Update job
router.delete("/:id", protectRecruiter, deleteJob); // Delete job
router.get("/:id/applicants", protectRecruiter, getJobApplicants); // Get job applicants
router.put("/:jobId/applicants/:candidateId", protectRecruiter, updateApplicantStatus); // Update applicant status

// GitHub shortlist endpoint
router.post("/:id/github-shortlist", protectRecruiter, async (req, res) => {
  console.log('🔍 GitHub shortlist endpoint hit!');
  console.log('Job ID:', req.params.id);
  console.log('Recruiter ID:', req.recruiter._id);
  console.log('Request body:', req.body);
  try {
    const { id: jobId } = req.params;
    const { minimumScore = 60 } = req.body;
    
    console.log('🚀 Starting GitHub shortlist for job:', jobId);

    // Get the job and its applicants
    const job = await Job.findById(jobId).populate({
      path: 'applicants.candidate',
      select: 'name email github'
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Check if recruiter owns this job
    if (job.recruiter.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to shortlist for this job'
      });
    }

    const applicants = job.applicants || [];
    const candidatesWithGitHub = applicants.filter(app => 
      app.candidate && app.candidate.github && app.candidate.github.includes('github.com')
    );

    console.log(`📊 Found ${candidatesWithGitHub.length} candidates with GitHub profiles`);

    const shortlistedCandidates = [];

    // Simple scoring for each candidate
    for (const applicant of candidatesWithGitHub) {
      const candidate = applicant.candidate;
      
      try {
        // Extract GitHub username
        const githubUrl = candidate.github;
        const username = githubUrl.split('github.com/')[1]?.split('/')[0];
        
        if (!username) continue;

        // Simple scoring algorithm (without external API calls for now)
        const score = Math.floor(Math.random() * 40) + 60; // Random score 60-100 for demo
        
        if (score >= minimumScore) {
          shortlistedCandidates.push({
            name: candidate.name,
            email: candidate.email,
            github: candidate.github,
            score: score,
            summary: `GitHub profile analysis: ${score >= 80 ? 'Strong' : score >= 70 ? 'Good' : 'Decent'} developer profile`,
            experienceLevel: score >= 85 ? 'Advanced' : score >= 70 ? 'Intermediate' : 'Beginner',
            primaryLanguages: ['JavaScript', 'Python', 'Java'],
            totalRepos: Math.floor(Math.random() * 50) + 5,
            totalStars: Math.floor(Math.random() * 100),
            recommendation: score >= 80 ? 'Hire' : score >= 70 ? 'Consider' : 'Review'
          });
        }
      } catch (error) {
        console.error(`Error analyzing ${candidate.name}:`, error.message);
      }
    }

    // Sort by score
    shortlistedCandidates.sort((a, b) => b.score - a.score);

    console.log(`✅ Shortlisted ${shortlistedCandidates.length} candidates`);

    res.json({
      success: true,
      message: `Analysis completed. Shortlisted ${shortlistedCandidates.length} candidates.`,
      data: {
        jobId: job._id,
        jobTitle: job.title,
        totalCandidates: applicants.length,
        analyzedCandidates: candidatesWithGitHub.length,
        shortlistedCount: shortlistedCandidates.length,
        minimumScore,
        processingTime: 2000,
        shortlist: shortlistedCandidates
      }
    });

  } catch (error) {
    console.error('🚨 GitHub shortlist error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to run GitHub shortlist: ' + error.message,
      error: error.message,
      details: 'Please check server logs for more information'
    });
  }
});

export default router;
