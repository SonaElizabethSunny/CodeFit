const express = require('express');
const router = express.Router();
const { getTest, submitTest } = require('../controllers/testController');
const { protect } = require('../middleware/authMiddleware');

// Candidate gets test for a job & stage
router.get('/:jobId/:stage', protect, getTest);

// Candidate submits test
router.post('/:jobId/:stage', protect, submitTest);

module.exports = router;
