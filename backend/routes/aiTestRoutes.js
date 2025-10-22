import express from "express";
import { generateQuestions } from "../controllers/aiTestController.js";
import { protectRecruiter } from "../middleware/authMiddleware.js";

const router = express.Router();

// AI generation route
router.post("/generate", protectRecruiter, generateQuestions);

// Test route without authentication for debugging
router.post("/generate-test", generateQuestions);

// Simple test endpoint
router.post("/simple-test", (req, res) => {
  console.log('Simple test endpoint hit:', req.body);
  res.json({
    success: true,
    message: "Simple test working",
    receivedData: req.body
  });
});

// Test route to verify the endpoint is working
router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "AI Test Routes are working",
    endpoint: "/api/tests-v2/generate",
    method: "POST"
  });
});

export default router;
