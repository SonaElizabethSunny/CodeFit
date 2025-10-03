import mongoose from "mongoose";

const companySchema = new mongoose.Schema({
  name: { type: String, required: true },
  logo: String,
  description: String,
  hrEmail: String,
  location: String,
}, { timestamps: true });

const Company = mongoose.model("Company", companySchema);
export default Company; // ✅ default export
