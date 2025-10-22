import express from "express";
import multer from "multer";
import {
  uploadCSV,
  createManualTest,
  getTest,
  getRecruiterTests,
  assignTest,
  submitTest,
  deleteTest
} from "../controllers/manualTestController.js";
import { protectRecruiter, protectCandidate } from "../middleware/authMiddleware.js";

// Multer configuration for debug endpoint
const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

const router = express.Router();

// Health check
router.get("/health/check", (req, res) => {
  res.json({ success: true, message: "Manual test routes working", timestamp: new Date().toISOString() });
});

// CSV Upload Route (Recruiter only)
router.post("/upload", protectRecruiter, uploadCSV);

// Simple test endpoint
router.post("/simple-test", (req, res) => {
  console.log('Simple test endpoint hit');
  res.json({ success: true, message: "Simple test working" });
});

// Debug CSV Upload Route (No validation)
router.post("/upload-debug", upload.single('csvFile'), async (req, res) => {
  try {
    console.log('=== DEBUG CSV Upload ===');
    console.log('File received:', req.file ? 'YES' : 'NO');
    
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const csv = await import('csv-parser');
    const fs = await import('fs');
    const questions = [];
    
    await new Promise((resolve, reject) => {
      fs.default.createReadStream(req.file.path)
        .pipe(csv.default())
        .on('data', (row) => {
          console.log('Raw CSV row:', row);
          
          // Simple processing - just create a basic question
          const question = {
            title: row.Question || 'Test Question',
            description: row.Question || 'Test Description',
            type: 'MCQ',
            marks: 1,
            options: {
              A: row.OptionA || 'Option A',
              B: row.OptionB || 'Option B', 
              C: row.OptionC || 'Option C',
              D: row.OptionD || 'Option D'
            },
            correctAnswer: 'A' // Always set to A for debugging
          };
          
          console.log('Processed question:', question);
          questions.push(question);
        })
        .on('end', resolve)
        .on('error', reject);
    });

    // Clean up
    fs.default.unlinkSync(req.file.path);

    console.log('Total questions processed:', questions.length);

    res.json({
      success: true,
      message: `Debug: Processed ${questions.length} questions`,
      data: { questions, totalQuestions: questions.length }
    });

  } catch (error) {
    console.error('Debug upload error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Test CSV Upload Route (No Auth - for testing)
router.post("/upload-test", uploadCSV);

// Manual Test Creation (Recruiter only)
router.post("/manual", protectRecruiter, createManualTest);

// Test Manual Creation (No Auth - for testing)
router.post("/manual-test", createManualTest);

// Get Test Details (Both recruiter and candidate)
router.get("/:id", getTest);

// Get Recruiter's Tests (Recruiter only)
router.get("/recruiter/my-tests", protectRecruiter, getRecruiterTests);

// Assign Test to Candidates (Recruiter only)
router.post("/assign", protectRecruiter, assignTest);

// Submit Test (Candidate only)
router.post("/submit", protectCandidate, submitTest);

// Delete Test (Recruiter only)
router.delete("/:testId", protectRecruiter, deleteTest);

// Health check
router.get("/health/check", (req, res) => {
  res.json({
    success: true,
    message: "Manual Test Routes are working",
    endpoints: {
      upload: "POST /api/manual-tests/upload",
      create: "POST /api/manual-tests/manual",
      getTest: "GET /api/manual-tests/:id",
      getMyTests: "GET /api/manual-tests/recruiter/my-tests",
      assign: "POST /api/manual-tests/assign",
      submit: "POST /api/manual-tests/submit"
    }
  });
});

export default router;
