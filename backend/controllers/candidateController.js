import Candidate from "../models/Candidate.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Register Candidate
export const registerCandidate = async (req, res) => {
  try {
    const { name, email, password, skills, experience, resume } = req.body;

    const existing = await Candidate.findOne({ email });
    if (existing) return res.status(400).json({ message: "Candidate already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const newCandidate = new Candidate({ name, email, password: hashedPassword, skills, experience, resume });
    await newCandidate.save();

    res.status(201).json({ message: "Candidate registered successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Login Candidate
export const loginCandidate = async (req, res) => {
  try {
    const { email, password } = req.body;
    const candidate = await Candidate.findOne({ email });
    if (!candidate) return res.status(404).json({ message: "Candidate not found" });

    const match = await bcrypt.compare(password, candidate.password);
    if (!match) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: candidate._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    res.json({ token, candidate });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get Profile
export const getCandidateProfile = async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.user.id).select("-password");
    res.json(candidate);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update Profile
export const updateCandidateProfile = async (req, res) => {
  try {
    const updated = await Candidate.findByIdAndUpdate(req.user.id, req.body, { new: true }).select("-password");
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
