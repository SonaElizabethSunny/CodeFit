const mongoose = require('mongoose');

const testSchema = new mongoose.Schema({
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  stage: { // Aptitude or Technical
    type: String,
    enum: ['Aptitude', 'Technical'],
    required: true
  },
  questions: [
    {
      question: { type: String, required: true },
      options: [String], // for MCQ
      correctAnswer: { type: String, required: true }
    }
  ]
}, { timestamps: true });

const Test = mongoose.model('Test', testSchema);
module.exports = Test;
