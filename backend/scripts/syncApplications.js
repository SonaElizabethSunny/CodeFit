import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Candidate from '../models/Candidate.js';

dotenv.config();

const syncApplications = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find all jobs with applicants
    const jobs = await Job.find({ 'applicants.0': { $exists: true } });
    console.log(`Found ${jobs.length} jobs with applicants`);

    for (const job of jobs) {
      console.log(`Processing job: ${job.title}`);
      
      for (const applicant of job.applicants) {
        const candidateId = applicant.candidate;
        const jobId = job._id;
        
        // Check if Application record already exists
        const existingApplication = await Application.findOne({ candidateId, jobId });
        
        if (!existingApplication) {
          // Create Application record
          const newApplication = await Application.create({
            candidateId,
            jobId,
            stageStatus: { applicationSelection: true },
            status: applicant.status === 'Shortlisted' ? 'In Review' : 'Pending',
            shortlisted: applicant.status === 'Shortlisted',
            appliedAt: applicant.appliedAt || new Date()
          });
          
          console.log(`Created application record for candidate ${candidateId} for job ${job.title}`);
        } else {
          // Update existing application with current status
          existingApplication.status = applicant.status === 'Shortlisted' ? 'In Review' : 'Pending';
          existingApplication.shortlisted = applicant.status === 'Shortlisted';
          await existingApplication.save();
          
          console.log(`Updated application record for candidate ${candidateId} for job ${job.title}`);
        }
      }
    }

    console.log('Sync completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error syncing applications:', error);
    process.exit(1);
  }
};

syncApplications();
