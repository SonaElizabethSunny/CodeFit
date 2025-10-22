import jwt from "jsonwebtoken";
import Candidate from "../models/Candidate.js";
import Recruiter from "../models/Recruiter.js";

// Middleware to protect candidate routes
export const protectCandidate = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const candidate = await Candidate.findById(decoded.id).select("-password");
      if (!candidate) {
        return res.status(401).json({ message: "Candidate not found" });
      }

      req.candidate = candidate;
      return next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  return res.status(401).json({ message: "Not authorized, no token" });
};

// Middleware to protect recruiter routes
export const protectRecruiter = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.recruiter = await Recruiter.findById(decoded.id).select("-password");
      next();
    } catch (error) {
      console.error(error);
      res.status(401).json({ message: "Not authorized, token failed" });
    }
  } else {
    res.status(401).json({ message: "Not authorized, no token" });
  }
};

// Middleware to protect routes for both candidates and recruiters
export const protectCandidateOrRecruiter = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Try to find as candidate first
      const candidate = await Candidate.findById(decoded.id).select("-password");
      if (candidate) {
        req.candidate = candidate;
        return next();
      }

      // Try to find as recruiter
      const recruiter = await Recruiter.findById(decoded.id).select("-password");
      if (recruiter) {
        req.recruiter = recruiter;
        return next();
      }

      return res.status(401).json({ message: "User not found" });
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  return res.status(401).json({ message: "Not authorized, no token" });
};
