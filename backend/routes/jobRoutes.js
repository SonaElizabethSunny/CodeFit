const express = require('express');
const router = express.Router();
const { getJobs, getJobById, createJob } = require('../controllers/jobController');
const { protect } = require('../middleware/authMiddleware');

// Candidate: get all jobs
router.get('/', getJobs);

// Candidate: get job details
router.get('/:id', getJobById);

// Recruiter: create job (later, for recruiter auth)
router.post('/', protect, createJob);

module.exports = router;
