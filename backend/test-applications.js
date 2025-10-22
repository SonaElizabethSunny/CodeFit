import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Application from './models/Application.js';
import Job from './models/Job.js';
import Candidate from './models/Candidate.js';

dotenv.config();

async function testApplications() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('🔗 Connected to MongoDB');

    // Check existing applications
    const applications = await Application.find({}).populate('jobId candidateId');
    console.log(`📊 Found ${applications.length} Application records:`);
    applications.forEach(app => {
      console.log(`  - Candidate: ${app.candidateId?.name || app.candidateId} | Job: ${app.jobId?.title || app.jobId} | Shortlisted: ${app.shortlisted}`);
    });

    // Check job applicants
    const jobs = await Job.find({ 'applicants.0': { $exists: true } }).populate('applicants.candidate');
    console.log(`\n📋 Found ${jobs.length} Jobs with applicants:`);
    jobs.forEach(job => {
      console.log(`  - Job: ${job.title} | Applicants: ${job.applicants.length}`);
      job.applicants.forEach(app => {
        console.log(`    * ${app.candidate?.name || app.candidate} (${app.status})`);
      });
    });

    // Check candidates with applied jobs
    const candidates = await Candidate.find({ 'appliedJobs.0': { $exists: true } }).populate('appliedJobs');
    console.log(`\n👤 Found ${candidates.length} Candidates with applied jobs:`);
    candidates.forEach(candidate => {
      console.log(`  - ${candidate.name} | Applied to: ${candidate.appliedJobs.length} jobs | Shortlisted: ${candidate.shortlisted}`);
    });

    mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error);
    mongoose.disconnect();
  }
}

testApplications();
