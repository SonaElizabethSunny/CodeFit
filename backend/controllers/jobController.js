const Job = require('../models/Job');

// @desc    Get all jobs
// @route   GET /jobs
// @access  Public
const getJobs = async (req, res) => {
  try {
    const jobs = await Job.find({});
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get job by ID
// @route   GET /jobs/:id
// @access  Public
const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (job) {
      res.json(job);
    } else {
      res.status(404).json({ message: 'Job not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Create job
// @route   POST /jobs
// @access  Private (Recruiter)
const createJob = async (req, res) => {
  const { companyName, title, location, description, eligibility, requiredSkills, type, applicationQuestions } = req.body;
  try {
    const job = await Job.create({
      companyName,
      title,
      location,
      description,
      eligibility,
      requiredSkills,
      type,
      applicationQuestions
    });
    res.status(201).json(job);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { getJobs, getJobById, createJob };
