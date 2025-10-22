import mongoose from "mongoose";
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import Candidate from "../models/Candidate.js";
/**
 * Candidate applies for a job
 * @route POST /applications/apply
 * @access Private (Candidate)
 */
export const applyJob = async (req, res) => {
  try {
    const { jobId, answers } = req.body;
    const candidateId = req.candidate?._id;

    if (!jobId) return res.status(400).json({ message: "Job ID is required" });
    if (!candidateId) return res.status(401).json({ message: "Candidate not found" });

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    // Prevent duplicate applications
    const existing = await Application.findOne({ candidateId, jobId });
    if (existing) return res.status(400).json({ message: "Already applied to this job" });

    const application = await Application.create({
      candidateId,
      jobId,
      answers: answers || [],
      stageStatus: { applicationSelection: true }, // first stage
    });

    res.status(201).json({ message: "Application submitted", application });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * Get all applications of logged-in candidate
 * @route GET /applications
 * @access Private (Candidate)
 */
export const getCandidateApplications = async (req, res) => {
  try {
    console.log('🔍 Fetching applications for candidate:', req.candidate._id);
    
    // Fetch all applications for the candidate
    const applications = await Application.find({ candidateId: req.candidate._id })
      .populate({
        path: "jobId",
        select: "title description location type company recruiter applicants requiredSkills experienceLevel salaryRange",
        populate: {
          path: "company",
          select: "name description"
        }
      })
      .sort({ appliedAt: -1 }); // Sort by newest first

    console.log(`✅ Found ${applications.length} applications for candidate`);

    // Transform applications to match frontend expectations
    const transformedApplications = await Promise.all(
      applications.map(async (application) => {
        let currentStatus = application.status;
        let isShortlisted = application.shortlisted;
        let appliedDate = application.appliedAt;

        // Get current status from Job model if available
        if (application.jobId) {
          const job = await Job.findById(application.jobId._id);
          if (job && job.applicants) {
            const applicant = job.applicants.find(
              applicant => applicant.candidate.toString() === req.candidate._id.toString()
            );

            if (applicant) {
              appliedDate = applicant.appliedAt;
              if (applicant.status === "Shortlisted") {
                currentStatus = "Shortlisted";
                isShortlisted = true;
              } else if (applicant.status === "Rejected") {
                currentStatus = "Rejected";
                isShortlisted = false;
              } else if (applicant.status === "Interview") {
                currentStatus = "Interview Scheduled";
                isShortlisted = true;
              } else {
                currentStatus = "Under Review";
              }
            }
          }
        }

        return {
          _id: application._id,
          currentStatus,
          isShortlisted,
          appliedDate,
          appliedAt: appliedDate,
          createdAt: application.appliedAt,
          jobDetails: {
            title: application.jobId?.title || 'Unknown Job',
            description: application.jobId?.description || '',
            location: application.jobId?.location || 'Remote',
            type: application.jobId?.type || 'Full-time',
            companyName: application.jobId?.company?.name || 'Unknown Company'
          },
          job: application.jobId
        };
      })
    );

    res.status(200).json(transformedApplications);
  } catch (error) {
    console.error('Error in getCandidateApplications:', error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * Get specific application details for candidate
 * @route GET /applications/:applicationId
 * @access Private (Candidate)
 */
export const getCandidateApplicationById = async (req, res) => {
  try {
    const { applicationId } = req.params;
    
    const application = await Application.findOne({ 
      _id: applicationId, 
      candidateId: req.candidate._id 
    })
      .populate({
        path: "jobId",
        select: "title description location type company recruiter applicants requiredSkills experienceLevel salaryRange",
        populate: {
          path: "company",
          select: "name description"
        }
      });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    // Get current status from Job model
    const job = await Job.findById(application.jobId._id);
    let currentStatus = application.status;
    let isShortlisted = application.shortlisted;
    let appliedDate = null;

    if (job) {
      const applicant = job.applicants.find(
        applicant => applicant.candidate.toString() === req.candidate._id.toString()
      );

      if (applicant) {
        appliedDate = applicant.appliedAt;
        if (applicant.status === "Shortlisted") {
          currentStatus = "Shortlisted";
          isShortlisted = true;
        } else if (applicant.status === "Rejected") {
          currentStatus = "Rejected";
          isShortlisted = false;
        } else if (applicant.status === "Interview") {
          currentStatus = "Interview Scheduled";
          isShortlisted = true;
        } else {
          currentStatus = "Under Review";
        }
      }
    }

    const detailedApplication = {
      ...application.toObject(),
      currentStatus,
      isShortlisted,
      appliedDate,
      jobDetails: {
        title: application.jobId.title,
        description: application.jobId.description,
        location: application.jobId.location,
        type: application.jobId.type,
        requiredSkills: application.jobId.requiredSkills,
        experienceLevel: application.jobId.experienceLevel,
        salaryRange: application.jobId.salaryRange,
        companyName: application.jobId.company?.name || "Unknown Company",
        companyDescription: application.jobId.company?.description || ""
      }
    };

    res.status(200).json(detailedApplication);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};


export const step1Application = async (req, res) => {
  try {
    const { jobId } = req.params;
    const candidateId = req.candidate._id;
    let application = await Application.findOne({ candidateId, jobId });
    if (!application) {
      application = await Application.create({ candidateId, jobId, stageStatus: { applicationSelection: true }, steps: {} });
    }
    application.steps.contact = req.body;
    await application.save();
    res.status(200).json({ message: "Step 1 saved" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const step2Application = async (req, res) => {
  try {
    const { jobId } = req.params;
    const candidateId = req.candidate._id;
    const application = await Application.findOne({ candidateId, jobId });
    application.steps.questions = req.body;
    await application.save();
    res.status(200).json({ message: "Step 2 saved" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const step3Application = async (req, res) => {
  try {
    const { jobId } = req.params;
    const candidateId = req.candidate._id;
    const application = await Application.findOne({ candidateId, jobId });
    application.steps.disclosures = req.body;
    await application.save();
    res.status(200).json({ message: "Step 3 saved" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const submitApplication = async (req, res) => {
  try {
    const { jobId } = req.params;
    const candidateId = req.candidate._id;
    const application = await Application.findOne({ candidateId, jobId });
    if (!application) return res.status(404).json({ message: "Application not found" });
    application.stageStatus.applicationSelection = true; // initial stage completed
    await application.save();
    res.status(200).json({ message: "Application submitted", application });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
/**
 * Update application stage
 * @route PUT /applications/stage
 * @access Private (Candidate)
 */
export const updateApplicationStage = async (req, res) => {
  try {
    const { jobId, stage } = req.body;
    const candidateId = req.candidate?._id;

    if (!jobId || !stage) return res.status(400).json({ message: "Job ID and stage are required" });

    const application = await Application.findOne({ candidateId, jobId });
    if (!application) return res.status(404).json({ message: "Application not found" });

    const validStages = ["applicationSelection","aptitudeTest","technicalTest","hrInterview","finalSelection"];
    if (!validStages.includes(stage)) return res.status(400).json({ message: "Invalid stage" });

    application.stageStatus[stage] = true;
    await application.save();

    res.status(200).json({ message: `${stage} completed`, application });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * Delete application (Candidate only)
 * @route DELETE /applications/:applicationId
 * @access Private (Candidate)
 */
export const deleteApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const candidateId = req.candidate._id;

    console.log('🗑️ Deleting application:', applicationId, 'for candidate:', candidateId);

    // Validate ObjectId format for applicationId
    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
      console.log('❌ Invalid application ID format:', applicationId);
      return res.status(400).json({ 
        success: false, 
        message: "Invalid application ID format" 
      });
    }

    // Find the application and verify ownership
    const application = await Application.findOne({ 
      _id: applicationId, 
      candidateId: candidateId 
    });

    if (!application) {
      console.log('❌ Application not found or not owned by candidate');
      return res.status(404).json({ 
        success: false, 
        message: "Application not found or you don't have permission to delete it" 
      });
    }

    // Remove the candidate from the job's applicants list
    const job = await Job.findById(application.jobId);
    if (job) {
      job.applicants = job.applicants.filter(
        applicant => applicant.candidate.toString() !== candidateId.toString()
      );
      await job.save();
      console.log('✅ Removed candidate from job applicants list');
    }

    // Remove the application from the candidate's applied jobs
    await Candidate.findByIdAndUpdate(candidateId, {
      $pull: { appliedJobs: application.jobId }
    });
    console.log('✅ Removed job from candidate\'s applied jobs');

    // Delete the application
    await Application.findByIdAndDelete(applicationId);
    console.log('✅ Deleted application from database');

    res.status(200).json({ 
      success: true, 
      message: "Application deleted successfully" 
    });
  } catch (error) {
    console.error('❌ Error deleting application:', error);
    res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};
