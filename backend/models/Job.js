import mongoose from "mongoose";

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company" },
  location: String,
  description: String,
  eligibility: String,
  requiredSkills: [String],
  type: { type: String, enum: ["Fresher", "Experienced"], default: "Fresher" },
  applicationQuestions: [String],
}, { timestamps: true });

const Job = mongoose.model("Job", jobSchema);
export default Job; // ✅ default export
