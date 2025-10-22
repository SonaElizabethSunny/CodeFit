import Recruiter from "../models/Recruiter.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// Register recruiter
export const registerRecruiter = async (req, res) => {
  const { name, email, password, companyName } = req.body;

  try {
    const existing = await Recruiter.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const recruiter = await Recruiter.create({
      name,
      email,
      password: hashedPassword,
      companyName,
    });

    res.status(201).json({
      _id: recruiter._id,
      name: recruiter.name,
      email: recruiter.email,
      token: generateToken(recruiter._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login recruiter
export const loginRecruiter = async (req, res) => {
  const { email, password } = req.body;

  try {
    const recruiter = await Recruiter.findOne({ email });
    if (!recruiter) return res.status(400).json({ message: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, recruiter.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid email or password" });

    res.status(200).json({
      _id: recruiter._id,
      name: recruiter.name,
      email: recruiter.email,
      token: generateToken(recruiter._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get logged-in recruiter profile
export const getRecruiterProfile = async (req, res) => {
  try {
    const recruiter = await Recruiter.findById(req.recruiter._id).select("-password");
    if (!recruiter) return res.status(404).json({ message: "Recruiter not found" });
    res.status(200).json(recruiter);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
