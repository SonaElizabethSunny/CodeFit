// backend/models/Application.js
import mongoose from "mongoose";

const StageEnum = ["Application", "Aptitude", "Technical", "HR", "Final"];
const StageStatusEnum = ["Pending", "In Progress", "Completed"];

const ApplicationSchema = new mongoose.Schema({
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  appliedAt: { type: Date, default: Date.now },

  // step-wise form data (multi-step application)
  steps: {
    contact: { type: Object, default: {} },
    questions: { type: Object, default: {} },
    disclosures: { type: Object, default: {} },
    review: { type: Object, default: {} },
  },

  // Stage tracking
  stage: { type: String, enum: StageEnum, default: "Application" },
  stageStatus: {
    applicationSelection: { type: Boolean, default: true },
    aptitudeTest: { type: Boolean, default: false },
    technicalTest: { type: Boolean, default: false },
    hrInterview: { type: Boolean, default: false },
    finalSelection: { type: Boolean, default: false },
  },

  // GitHub scoring (for experienced candidates)
  githubScore: { type: Number, default: 0 },
  githubDetails: { type: Object, default: {} },

  // Test results
  testResults: [
    {
      testId: { type: mongoose.Schema.Types.ObjectId, ref: "Test" },
      type: { type: String }, // aptitude | technical
      score: { type: Number },
      maxScore: { type: Number },
      percentage: { type: Number },
      status: { type: String, enum: ["passed", "failed", "in_progress"], default: "in_progress" },
      submittedAt: { type: Date, default: Date.now },
    },
  ],

  // Tips/messages for candidate
  tips: [
    {
      message: String,
      from: { type: String, default: "system" },
      createdAt: { type: Date, default: Date.now },
    },
  ],

  status: { type: String, enum: ["Pending", "In Review", "Selected", "Rejected"], default: "Pending" },
  shortlisted: { type: Boolean, default: false },
});

const Application = mongoose.model("Application", ApplicationSchema);
export default Application;
