import mongoose from "mongoose";

const candidateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  skills: [String],
  experience: String,
  resume: String,
}, { timestamps: true });

const Candidate = mongoose.model("Candidate", candidateSchema);
export default Candidate; // ✅ default export
