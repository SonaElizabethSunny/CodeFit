import express from 'express';
import {
  createCodingTest,
  getRecruiterCodingTests,
  getAvailableCodingTests,
  getCodingTestById,
  runCode,
  submitCodingTest,
  getCodingTestResults,
  deleteCodingTest
} from '../controllers/codingTestController.js';
import { protectRecruiter, protectCandidate, protectCandidateOrRecruiter } from '../middleware/authMiddleware.js';

const router = express.Router();

// Recruiter routes
router.post('/', protectRecruiter, createCodingTest);
router.get('/recruiter/my-tests', protectRecruiter, getRecruiterCodingTests);
router.get('/:testId/results', protectRecruiter, getCodingTestResults);
router.delete('/:testId', protectRecruiter, deleteCodingTest);

// Candidate routes
router.get('/candidate/available', protectCandidate, getAvailableCodingTests);
router.post('/:testId/submit', protectCandidate, submitCodingTest);

// Shared routes (both recruiter and candidate can access)
router.get('/:testId', protectCandidateOrRecruiter, getCodingTestById); // Both can access
router.post('/run-code', runCode); // For testing code execution

export default router;
