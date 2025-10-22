import mongoose from "mongoose";

// Question Schema for MCQ and Descriptive questions
const questionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['MCQ', 'Coding', 'Descriptive'],
    required: true
  },
  // For MCQ questions
  options: {
    A: { type: String },
    B: { type: String },
    C: { type: String },
    D: { type: String }
  },
  correctAnswer: {
    type: String,
    enum: ['A', 'B', 'C', 'D', '']
  },
  marks: {
    type: Number,
    required: true,
    min: 1
  },
  // For coding questions
  constraints: String,
  sampleInput: String,
  sampleOutput: String,
  testCases: [{
    input: String,
    expectedOutput: String,
    isHidden: { type: Boolean, default: false }
  }],
  allowedLanguages: [{
    type: String,
    enum: ['python', 'javascript', 'java', 'cpp', 'c']
  }],
  timeLimit: {
    type: Number, // in minutes
    default: 30
  }
});

// Coding Question Schema (separate for better organization)
const codingQuestionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  constraints: String,
  sampleInput: String,
  sampleOutput: String,
  testCases: [{
    input: String,
    expectedOutput: String,
    isHidden: { type: Boolean, default: false }
  }],
  allowedLanguages: [{
    type: String,
    enum: ['python', 'javascript', 'java', 'cpp', 'c'],
    default: ['python', 'javascript']
  }],
  points: {
    type: Number,
    required: true,
    min: 1
  },
  timeLimit: {
    type: Number, // in minutes
    default: 30
  }
});

// Main Test Schema
const manualTestSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  recruiterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Recruiter',
    required: true
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job'
  },
  duration: {
    type: Number, // in minutes
    required: true,
    min: 1
  },
  // MCQ and Descriptive questions
  questions: [questionSchema],
  // Coding questions (separate tab)
  codingQuestions: [codingQuestionSchema],
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  totalMarks: {
    type: Number,
    default: 0
  },
  passingMarks: {
    type: Number,
    default: 0
  },
  instructions: {
    type: String,
    default: 'Please read all questions carefully and answer to the best of your ability.'
  },
  // Assignment tracking
  assignedCandidates: [{
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Candidate'
    },
    assignedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['assigned', 'started', 'submitted', 'evaluated'],
      default: 'assigned'
    }
  }],
  // Settings
  settings: {
    shuffleQuestions: { type: Boolean, default: false },
    showResultsImmediately: { type: Boolean, default: false },
    allowReview: { type: Boolean, default: true },
    proctoring: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

// Calculate total marks before saving
manualTestSchema.pre('save', function(next) {
  let totalMarks = 0;
  
  // Add marks from regular questions
  this.questions.forEach(question => {
    totalMarks += question.marks;
  });
  
  // Add points from coding questions
  this.codingQuestions.forEach(question => {
    totalMarks += question.points;
  });
  
  this.totalMarks = totalMarks;
  
  // Set default passing marks to 40% if not set
  if (this.passingMarks === 0) {
    this.passingMarks = Math.ceil(totalMarks * 0.4);
  }
  
  next();
});

// Instance methods
manualTestSchema.methods.assignToCandidate = function(candidateId) {
  const existingAssignment = this.assignedCandidates.find(
    assignment => assignment.candidateId.toString() === candidateId.toString()
  );
  
  if (!existingAssignment) {
    this.assignedCandidates.push({ candidateId });
    return this.save();
  }
  
  return Promise.resolve(this);
};

manualTestSchema.methods.getAssignedCandidates = function() {
  return this.populate('assignedCandidates.candidateId', 'name email');
};

// Static methods
manualTestSchema.statics.findByRecruiter = function(recruiterId) {
  return this.find({ recruiterId }).sort({ createdAt: -1 });
};

manualTestSchema.statics.findPublished = function() {
  return this.find({ status: 'published' }).sort({ createdAt: -1 });
};

const ManualTest = mongoose.model('ManualTest', manualTestSchema);

export default ManualTest;
