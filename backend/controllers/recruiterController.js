import Recruiter from "../models/Recruiter.js";
import Company from "../models/Company.js";
import Job from "../models/Job.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// -------------------------
// Register Recruiter
// -------------------------
export const registerRecruiter = async (req, res) => {
  try {
    const { name, email, password, companyName, logo, description, hrEmail, location } = req.body;

    const existingRecruiter = await Recruiter.findOne({ email });
    if (existingRecruiter) return res.status(400).json({ message: "Recruiter already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    // Create company first
    const company = new Company({ name: companyName, logo, description, hrEmail, location });
    await company.save();

    const recruiter = new Recruiter({
      name,
      email,
      password: hashedPassword,
      company: company._id,
    });
    await recruiter.save();

    const token = jwt.sign({ id: recruiter._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    res.status(201).json({ message: "Recruiter registered successfully", recruiter, token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// -------------------------
// Login Recruiter
// -------------------------
export const loginRecruiter = async (req, res) => {
  try {
    const { email, password } = req.body;
    const recruiter = await Recruiter.findOne({ email }).populate("company");
    if (!recruiter) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, recruiter.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: recruiter._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    res.json({ token, recruiter });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// -------------------------
// Post a Job
// -------------------------
export const postJob = async (req, res) => {
  try {
    const { title, location, description, eligibility, requiredSkills, type, applicationQuestions } = req.body;

    const job = new Job({
      title,
      company: req.user.company._id,
      location,
      description,
      eligibility,
      requiredSkills,
      type,
      applicationQuestions,
    });

    await job.save();
    res.status(201).json({ message: "Job posted successfully", job });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// -------------------------
// Get Recruiter's Jobs
// -------------------------
export const getRecruiterJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ company: req.user.company._id }).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
