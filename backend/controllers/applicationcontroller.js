const Application = require('../models/Application');
const Job = require('../models/Job');

// @desc    Candidate applies for a job
// @route   POST /applications/apply
// @access  Private
const applyJob = async (req, res) => {
  const { jobId, answers } = req.body;
  const candidateId = req.candidate._id;

  try {
    // Check if candidate already applied
    const existingApplication = await Application.findOne({ candidateId, jobId });
    if (existingApplication) {
      return res.status(400).json({ message: 'You have already applied to this job' });
    }

    const application = await Application.create({
      candidateId,
      jobId,
      answers,
      stageStatus: 'Application Selection'
    });

    res.status(201).json(application);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update application stage
// @route   PUT /applications/:id/stage
// @access  Private (Recruiter)
const updateStageStatus = async (req, res) => {
  const { stageStatus } = req.body; // new stage
  try {
    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Update stage status
    application.stageStatus = stageStatus;
    await application.save();

    res.json({ message: 'Stage updated', application });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all applications of logged-in candidate
// @route   GET /applications
// @access  Private
const getCandidateApplications = async (req, res) => {
  try {
    const applications = await Application.find({ candidateId: req.candidate._id })
      .populate('jobId', 'title companyName location type')
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { applyJob, getCandidateApplications, updateStageStatus };
