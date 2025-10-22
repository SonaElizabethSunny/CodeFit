import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";

// Routes
import candidateRoutes from "./routes/candidateRoutes.js";
import recruiterRoutes from "./routes/recruiterRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import testRoutes from "./routes/testRoutes.js";
import enhancedTestRoutes from "./routes/enhancedTestRoutes.js";
import aiTestRoutes from "./routes/aiTestRoutes.js";
import testAiGeneration from "./routes/testAiGeneration.js";
import manualTestRoutes from "./routes/manualTestRoutes.js";
import candidateTestRoutes from "./routes/candidateTestRoutes.js";
import simpleCodeRoutes from "./routes/simpleCodeRoutes.js";
import codingTestRoutes from "./routes/codingTestRoutes.js";
import codeRunRoutes from "./routes/codeRunRoutes.js";
// import githubRoutes from "./routes/githubRoutes.js";
import stageRoutes from "./routes/stageRoutes.js";
import companyProfileRoutes from "./routes/companyProfileRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";

// Import controller for test-results endpoint
import { getTestResultsByCandidateAndJob } from "./controllers/testController.js";
import { protectRecruiter } from "./middleware/authMiddleware.js";

dotenv.config();
connectDB();

const app = express();
app.use(cors({ 
  origin: ["http://localhost:3001", "http://localhost:3002", "http://localhost:3003"],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Debug middleware to log all requests
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Application routes (more specific, should come first)
app.use("/auth/candidate/applications", applicationRoutes);

// Candidate routes
app.use("/auth/candidate", candidateRoutes);

// Recruiter routes
app.use("/auth/recruiter", recruiterRoutes);

// Job routes
app.use("/api/jobs", jobRoutes);

// Test routes
app.use("/api/tests", testRoutes);
app.use("/api/tests-v2", enhancedTestRoutes);
app.use("/api/tests-v2", aiTestRoutes);
app.use("/api/tests-v2", testAiGeneration);

// Direct route for test-results endpoint (to avoid route conflicts)
app.get("/api/test-results", protectRecruiter, getTestResultsByCandidateAndJob);

// Manual test routes
app.use("/api/manual-tests", manualTestRoutes);
app.use("/api/candidate-tests", candidateTestRoutes);
app.use("/api/code", simpleCodeRoutes);

// Coding test routes
app.use("/api/coding-tests", codingTestRoutes);

// Code run routes (for live test execution like HackerRank)
app.use("/api/code-run", codeRunRoutes);

// GitHub routes (temporarily disabled)
// app.use("/api/github", githubRoutes);

// Stage routes
app.use("/api/stages", stageRoutes);

// Company profile routes
app.use("/api/company-profiles", companyProfileRoutes);

// Message routes
app.use("/api/messages", messageRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "CodeFit API is running successfully",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || "development",
    version: "1.0.0"
  });
});

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Welcome to CodeFit API",
    version: "1.0.0",
    documentation: "See README.md for API documentation",
    endpoints: {
      health: "/health",
      auth: "/auth/{candidate|recruiter}/{login|register}",
      jobs: "/api/jobs",
      tests: "/api/tests",
      github: "/api/github/analyze"
    }
  });
});

export default app;
