import mongoose from "mongoose";

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company" },
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: "Recruiter", required: true },
  location: String,
  description: String,
  eligibility: String,
  requiredSkills: [String],
  experienceLevel: { type: String, enum: ["Entry Level", "Mid Level", "Senior Level"], default: "Entry Level" },
  salaryRange: {
    min: Number,
    max: Number,
    currency: { type: String, default: "USD" }
  },
  deadline: Date,
  type: { type: String, enum: ["Full-time", "Part-time", "Contract", "Internship"], default: "Full-time" },
  applicationQuestions: [String],
  status: { type: String, enum: ["Active", "Closed", "Draft"], default: "Active" },
  applicants: [{
    candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate" },
    appliedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["Applied", "Shortlisted", "Rejected", "Interview"], default: "Applied" },
    technicalScore: { type: Number, default: null },
    technicalMaxScore: { type: Number, default: null },
    aptitudeScore: { type: Number, default: null },
    aptitudeMaxScore: { type: Number, default: null }
  }]
}, { timestamps: true });

const Job = mongoose.model("Job", jobSchema);
export default Job; // ✅ default export
