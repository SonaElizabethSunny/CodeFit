import mongoose from "mongoose";

const candidateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  github: { type: String },
  linkedin: { type: String },
  skills: [String],
  resume: String,
  shortlisted: { type: Boolean, default: false },
  appliedJobs: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
    },
  ],
  githubAnalysis: {
    skills: [String],
    experienceLevel: String,
    expertise: [String],
    recommendedRoles: [String],
    summary: String,
    analyzedAt: Date,
    githubStats: {
      publicRepos: Number,
      followers: Number,
      following: Number
    }
  }
}, { timestamps: true });

const Candidate = mongoose.model("Candidate", candidateSchema);
export default Candidate;
