import Candidate from "../models/Candidate.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// Register candidate
export const registerCandidate = async (req, res) => {
  const { name, email, password, skills, github, linkedin } = req.body;

  try {
    const existing = await Candidate.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const candidate = await Candidate.create({
      name,
      email,
      password: hashedPassword,
      skills,
      github,
      linkedin,
    });

    res.status(201).json({
      _id: candidate._id,
      name: candidate.name,
      email: candidate.email,
      github: candidate.github,
      linkedin: candidate.linkedin,
      token: generateToken(candidate._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login candidate
export const loginCandidate = async (req, res) => {
  const { email, password } = req.body;

  try {
    const candidate = await Candidate.findOne({ email });
    if (!candidate) return res.status(400).json({ message: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, candidate.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid email or password" });

    res.status(200).json({
      _id: candidate._id,
      name: candidate.name,
      email: candidate.email,
      github: candidate.github,
      linkedin: candidate.linkedin,
      token: generateToken(candidate._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get logged-in candidate profile
export const getCandidateProfile = async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.candidate._id).select("-password");
    if (!candidate) return res.status(404).json({ message: "Candidate not found" });
    res.status(200).json(candidate);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
