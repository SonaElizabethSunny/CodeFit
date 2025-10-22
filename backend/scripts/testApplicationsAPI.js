import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Application from '../models/Application.js';
import Job from '../models/Job.js';
import Candidate from '../models/Candidate.js';

dotenv.config();

const testApplicationsAPI = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find a candidate (karthik)
    const candidate = await Candidate.findOne({ name: /karthik/i });
    if (!candidate) {
      console.log('No candidate found with name karthik');
      process.exit(1);
    }
    console.log(`Found candidate: ${candidate.name} (${candidate._id})`);

    // Find applications for this candidate
    const applications = await Application.find({ candidateId: candidate._id })
      .populate({
        path: "jobId",
        select: "title location type company recruiter applicants",
        populate: {
          path: "company",
          select: "name"
        }
      })
      .sort({ createdAt: -1 });

    console.log(`Found ${applications.length} applications for ${candidate.name}`);

    // Process each application to show enhanced data
    for (const app of applications) {
      const job = await Job.findById(app.jobId._id);
      let currentStatus = app.status;
      let isShortlisted = app.shortlisted;

      if (job) {
        // Find the applicant in the job's applicants array
        const applicant = job.applicants.find(
          applicant => applicant.candidate.toString() === candidate._id.toString()
        );

        if (applicant) {
          console.log(`\n--- Application for ${job.title} ---`);
          console.log(`Original status: ${app.status}`);
          console.log(`Job applicant status: ${applicant.status}`);
          console.log(`Original shortlisted: ${app.shortlisted}`);
          
          // Update status based on Job model data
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

          console.log(`Enhanced status: ${currentStatus}`);
          console.log(`Enhanced shortlisted: ${isShortlisted}`);
          console.log(`Company: ${app.jobId.company?.name || 'Unknown'}`);
          console.log(`Applied: ${applicant.appliedAt}`);
        }
      }
    }

    console.log('\n✅ Test completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error testing applications API:', error);
    process.exit(1);
  }
};

testApplicationsAPI();
