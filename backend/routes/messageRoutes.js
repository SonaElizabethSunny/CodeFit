import express from 'express';
import {
  sendMessageToCandidate,
  getRecruiterMessages,
  getCandidateMessages,
  markMessageAsRead,
  deleteMessage,
  getMessageStats
} from '../controllers/messageController.js';
import { protectRecruiter, protectCandidate } from '../middleware/authMiddleware.js';

const router = express.Router();

// Recruiter routes
router.post('/send', protectRecruiter, sendMessageToCandidate);
router.get('/recruiter/sent', protectRecruiter, getRecruiterMessages);
router.get('/recruiter/stats', protectRecruiter, getMessageStats);
router.delete('/:messageId', protectRecruiter, deleteMessage);

// Candidate routes
router.get('/candidate/inbox', protectCandidate, getCandidateMessages);
router.patch('/:messageId/read', protectCandidate, markMessageAsRead);

export default router;
