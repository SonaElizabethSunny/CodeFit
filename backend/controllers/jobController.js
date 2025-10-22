import Job from "../models/Job.js";
import Candidate from "../models/Candidate.js";
import Company from "../models/Company.js";
import Application from "../models/Application.js";

// Get all active jobs (for candidates)
export const getJobs = async (req, res) => {
  try {
    console.log('🔍 Fetching all jobs for candidates...');
    
    // Fetch all jobs from database with populated company and recruiter info
    const jobs = await Job.find({})
      .populate("company", "name logo description")
      .populate("recruiter", "name email")
      .sort({ createdAt: -1 }); // Sort by newest first

    console.log(`✅ Found ${jobs.length} jobs in database`);
    
    // Transform the data to match frontend expectations
    const transformedJobs = jobs.map(job => ({
      _id: job._id,
      title: job.title,
      description: job.description,
      location: job.location,
      type: job.type,
      experienceLevel: job.experienceLevel,
      requiredSkills: job.requiredSkills || [],
      companyName: job.company?.name || 'Unknown Company',
      company: job.company,
      recruiter: job.recruiter,
      createdAt: job.createdAt,
      deadline: job.deadline,
      salaryRange: job.salaryRange
    }));

    res.json(transformedJobs);
  } catch (error) {
    console.error('❌ Error fetching jobs:', error);
    res.status(500).json({ message: error.message });
  }
};
// Get job by ID
export const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate("company", "name logo description")
      .populate("recruiter", "name email");
    
    if (!job) return res.status(404).json({ message: "Job not found" });
    res.json(job);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create job (Recruiter only)
export const createJob = async (req, res) => {
  console.log('🚀 Job creation request received');
  console.log('Request body:', JSON.stringify(req.body, null, 2));
  console.log('Recruiter ID:', req.recruiter?._id);

  const { 
    title, 
    description, 
    location, 
    requiredSkills, 
    experienceLevel, 
    salaryRange, 
    deadline, 
    type,
    companyName 
  } = req.body;

  try {
    // Validate required fields
    if (!title || !description || !companyName) {
      console.log('❌ Missing required fields');
      return res.status(400).json({ 
        message: "Title, description, and company name are required" 
      });
    }

    if (!req.recruiter || !req.recruiter._id) {
      console.log('❌ No recruiter found in request');
      return res.status(401).json({ 
        message: "Recruiter authentication required" 
      });
    }

    console.log('✅ Validation passed, creating company...');

    // Find or create company
    let company = await Company.findOne({ name: companyName });
    if (!company) {
      console.log('📝 Creating new company:', companyName);
      company = await Company.create({ name: companyName });
    } else {
      console.log('✅ Found existing company:', companyName);
    }

    console.log('📝 Creating job...');

    const jobData = {
      title,
      description,
      location,
      requiredSkills: requiredSkills || [],
      experienceLevel: experienceLevel || 'Entry Level',
      salaryRange: salaryRange || { min: 0, max: 0, currency: 'USD' },
      deadline: deadline || null,
      type: type || 'Full-time',
      company: company._id,
      recruiter: req.recruiter._id
    };

    console.log('Job data to create:', JSON.stringify(jobData, null, 2));

    const job = await Job.create(jobData);

    console.log('✅ Job created with ID:', job._id);

    const populatedJob = await Job.findById(job._id)
      .populate("company", "name")
      .populate("recruiter", "name email");

    console.log('✅ Job creation successful');
    res.status(201).json(populatedJob);
  } catch (error) {
    console.error('❌ Job creation error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: error.message,
      details: error.name === 'ValidationError' ? error.errors : undefined
    });
  }
};

// Get jobs posted by recruiter
export const getRecruiterJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ recruiter: req.recruiter._id })
      .populate("company", "name")
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update job (Recruiter only)
export const updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    // Check if recruiter owns this job
    if (job.recruiter.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({ message: "Not authorized to update this job" });
    }

    const updatedJob = await Job.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate("company", "name");

    res.json(updatedJob);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete job (Recruiter only)
export const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    // Check if recruiter owns this job
    if (job.recruiter.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this job" });
    }

    await Job.findByIdAndDelete(req.params.id);
    res.json({ message: "Job deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Apply for job (Candidate only)
export const applyForJob = async (req, res) => {
  try {
    const jobId = req.params.id;
    const candidateId = req.candidate._id;

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    // Check if already applied
    const alreadyApplied = job.applicants.some(
      applicant => applicant.candidate.toString() === candidateId.toString()
    );

    if (alreadyApplied) {
      return res.status(400).json({ message: "Already applied for this job" });
    }

    // Add applicant to job
    job.applicants.push({
      candidate: candidateId,
      status: "Applied"
    });

    await job.save();

    // Add job to candidate's applied jobs
    await Candidate.findByIdAndUpdate(candidateId, {
      $addToSet: { appliedJobs: jobId }
    });

    // Create Application record for candidate dashboard
    const existingApplication = await Application.findOne({ candidateId, jobId });
    if (!existingApplication) {
      await Application.create({
        candidateId,
        jobId,
        stageStatus: { applicationSelection: true },
        answers: []
      });
    }

    res.json({ message: "Application submitted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get job applicants (Recruiter only)
export const getJobApplicants = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate({
        path: "applicants.candidate",
        select: "name email skills github linkedin githubAnalysis"
      });

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    // Check if recruiter owns this job
    if (job.recruiter.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({ message: "Not authorized to view applicants" });
    }

    res.json(job.applicants);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update applicant status (Recruiter only)
export const updateApplicantStatus = async (req, res) => {
  try {
    const { jobId, candidateId } = req.params;
    const { status } = req.body;

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    // Check if recruiter owns this job
    if (job.recruiter.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Find and update applicant status
    const applicant = job.applicants.find(
      app => app.candidate.toString() === candidateId
    );

    if (!applicant) {
      return res.status(404).json({ message: "Applicant not found" });
    }

    applicant.status = status;
    await job.save();

    // Also update the Application model to sync the status
    const application = await Application.findOne({ 
      candidateId: candidateId, 
      jobId: jobId 
    });

    if (application) {
      // Update application status and shortlisted flag
      if (status === "Shortlisted") {
        application.status = "In Review";
        application.shortlisted = true;
      } else if (status === "Rejected") {
        application.status = "Rejected";
        application.shortlisted = false;
      } else if (status === "Interview") {
        application.status = "In Review";
        application.shortlisted = true;
        // Move to next stage if shortlisted for interview
        application.stageStatus.aptitudeTest = true;
      } else {
        application.status = "Pending";
        application.shortlisted = false;
      }
      
      await application.save();
    }

    res.json({ message: "Applicant status updated successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
