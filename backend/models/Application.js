import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema({
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate" },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
  answers: [String],
  stageStatus: { type: String, default: "Application Selection" }, // application stage
}, { timestamps: true });

const Application = mongoose.model("Application", applicationSchema);
export default Application; // ✅ default export
