const express = require('express');
const router = express.Router();
const { applyJob, getCandidateApplications } = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { updateStageStatus } = require('../controllers/applicationController');

// Candidate applies for a job
router.post('/apply', protect, applyJob);

// Get all applications for a candidate
router.get('/', protect, getCandidateApplications);

// Recruiter updates candidate stage
router.put('/:id/stage', protect, updateStageStatus);

module.exports = router;
