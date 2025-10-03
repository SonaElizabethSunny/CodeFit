const Test = require('../models/Test');
const Application = require('../models/Application');

// @desc    Get test questions
const getTest = async (req, res) => {
  const { jobId, stage } = req.params;
  try {
    const test = await Test.findOne({ jobId, stage });
    if (!test) return res.status(404).json({ message: 'Test not found' });
    res.json({ questions: test.questions.map(q => ({ question: q.question, options: q.options })) });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Submit test answers
const submitTest = async (req, res) => {
  const { jobId, stage } = req.params;
  const { answers } = req.body; // { question: answer }
  const candidateId = req.candidate._id;

  try {
    const test = await Test.findOne({ jobId, stage });
    if (!test) return res.status(404).json({ message: 'Test not found' });

    // Calculate score
    let score = 0;
    test.questions.forEach(q => {
      if (answers[q.question] && answers[q.question] === q.correctAnswer) {
        score += 1;
      }
    });

    // Update Application
    const application = await Application.findOne({ candidateId, jobId });
    if (!application) return res.status(404).json({ message: 'Application not found' });

    application.answers[stage] = answers; // store answers
    application.score += score;
    
    // Move to next stage
    if(stage === 'Aptitude') application.stageStatus = 'Technical';
    else if(stage === 'Technical') application.stageStatus = 'HR';
    
    await application.save();
    
    res.json({ message: 'Test submitted', score, nextStage: application.stageStatus });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { getTest, submitTest };
