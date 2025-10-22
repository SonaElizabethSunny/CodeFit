import mongoose from "mongoose";

// MCQ/Descriptive Response Schema
const responseSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  questionType: {
    type: String,
    enum: ['MCQ', 'Descriptive'],
    required: true
  },
  answer: {
    type: String, // For MCQ: 'A', 'B', 'C', 'D'; For Descriptive: text answer
    required: true
  },
  isCorrect: {
    type: Boolean, // Only applicable for MCQ
    default: null
  },
  marksObtained: {
    type: Number,
    default: 0
  },
  timeTaken: {
    type: Number, // in seconds
    default: 0
  }
});

// Coding Response Schema
const codeSubmissionSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  language: {
    type: String,
    enum: ['python', 'javascript', 'java', 'cpp', 'c'],
    required: true
  },
  code: {
    type: String,
    required: true
  },
  // Test case results
  testResults: [{
    testCaseIndex: Number,
    input: String,
    expectedOutput: String,
    actualOutput: String,
    passed: Boolean,
    executionTime: Number, // in milliseconds
    memoryUsed: Number // in KB
  }],
  // Overall results
  totalTestCases: {
    type: Number,
    default: 0
  },
  passedTestCases: {
    type: Number,
    default: 0
  },
  score: {
    type: Number, // percentage
    default: 0
  },
  pointsObtained: {
    type: Number,
    default: 0
  },
  executionStatus: {
    type: String,
    enum: ['success', 'compilation_error', 'runtime_error', 'timeout', 'memory_limit'],
    default: 'success'
  },
  executionMessage: String,
  timeTaken: {
    type: Number, // in seconds
    default: 0
  },
  // Code execution details
  compilationOutput: String,
  runtimeOutput: String
});

// Main Test Submission Schema
const testSubmissionSchema = new mongoose.Schema({
  testId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ManualTest',
    required: true
  },
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
    required: true
  },
  // MCQ and Descriptive responses
  responses: [responseSchema],
  // Coding submissions
  codeSubmissions: [codeSubmissionSchema],
  // Overall submission details
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date
  },
  totalTimeTaken: {
    type: Number, // in minutes
    default: 0
  },
  status: {
    type: String,
    enum: ['in_progress', 'submitted', 'evaluated', 'expired'],
    default: 'in_progress'
  },
  // Scoring
  totalMarksObtained: {
    type: Number,
    default: 0
  },
  totalPossibleMarks: {
    type: Number,
    default: 0
  },
  percentage: {
    type: Number,
    default: 0
  },
  passed: {
    type: Boolean,
    default: false
  },
  // Auto-save functionality
  autoSaveData: {
    responses: [responseSchema],
    codeSubmissions: [{
      questionId: mongoose.Schema.Types.ObjectId,
      language: String,
      code: String,
      lastSaved: { type: Date, default: Date.now }
    }],
    lastAutoSave: {
      type: Date,
      default: Date.now
    }
  },
  // Proctoring data (if enabled)
  proctoringData: {
    tabSwitches: { type: Number, default: 0 },
    copyPasteAttempts: { type: Number, default: 0 },
    fullscreenExits: { type: Number, default: 0 },
    suspiciousActivity: [{
      type: String,
      timestamp: Date,
      details: String
    }]
  },
  // Submission metadata
  browserInfo: {
    userAgent: String,
    screenResolution: String,
    timezone: String
  },
  ipAddress: String
}, {
  timestamps: true
});

// Indexes for better query performance
testSubmissionSchema.index({ testId: 1, candidateId: 1 }, { unique: true });
testSubmissionSchema.index({ candidateId: 1, status: 1 });
testSubmissionSchema.index({ testId: 1, status: 1 });

// Pre-save middleware to calculate scores
testSubmissionSchema.pre('save', function(next) {
  if (this.status === 'submitted' || this.status === 'evaluated') {
    // Calculate total marks from responses
    let totalMarks = 0;
    this.responses.forEach(response => {
      totalMarks += response.marksObtained;
    });
    
    // Add points from coding submissions
    this.codeSubmissions.forEach(submission => {
      totalMarks += submission.pointsObtained;
    });
    
    this.totalMarksObtained = totalMarks;
    
    // Calculate percentage
    if (this.totalPossibleMarks > 0) {
      this.percentage = Math.round((totalMarks / this.totalPossibleMarks) * 100);
    }
    
    // Calculate total time taken
    if (this.startTime && this.endTime) {
      this.totalTimeTaken = Math.round((this.endTime - this.startTime) / (1000 * 60)); // in minutes
    }
  }
  
  next();
});

// Instance methods
testSubmissionSchema.methods.calculateScore = function() {
  let totalMarks = 0;
  
  // Calculate marks from MCQ responses
  this.responses.forEach(response => {
    totalMarks += response.marksObtained;
  });
  
  // Calculate points from coding submissions
  this.codeSubmissions.forEach(submission => {
    totalMarks += submission.pointsObtained;
  });
  
  this.totalMarksObtained = totalMarks;
  
  if (this.totalPossibleMarks > 0) {
    this.percentage = Math.round((totalMarks / this.totalPossibleMarks) * 100);
  }
  
  return totalMarks;
};

testSubmissionSchema.methods.submitTest = function() {
  this.status = 'submitted';
  this.endTime = new Date();
  this.calculateScore();
  return this.save();
};

testSubmissionSchema.methods.autoSave = function(data) {
  this.autoSaveData = {
    ...data,
    lastAutoSave: new Date()
  };
  return this.save();
};

// Static methods
testSubmissionSchema.statics.findByCandidate = function(candidateId) {
  return this.find({ candidateId })
    .populate('testId', 'title description duration totalMarks')
    .sort({ createdAt: -1 });
};

testSubmissionSchema.statics.findByTest = function(testId) {
  return this.find({ testId })
    .populate('candidateId', 'name email')
    .sort({ createdAt: -1 });
};

testSubmissionSchema.statics.getTestStatistics = function(testId) {
  return this.aggregate([
    { $match: { testId: mongoose.Types.ObjectId(testId), status: 'submitted' } },
    {
      $group: {
        _id: null,
        totalSubmissions: { $sum: 1 },
        averageScore: { $avg: '$percentage' },
        highestScore: { $max: '$percentage' },
        lowestScore: { $min: '$percentage' },
        passedCount: { $sum: { $cond: ['$passed', 1, 0] } }
      }
    }
  ]);
};

const TestSubmission = mongoose.model('TestSubmission', testSubmissionSchema);

export default TestSubmission;
