import mongoose from "mongoose";

const questionResultSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  questionType: { type: String, enum: ['coding', 'mcq', 'descriptive', 'fill-blank'], required: true },
  
  // Answer data
  answer: mongoose.Schema.Types.Mixed, // Can be string, array, object
  
  // For coding questions
  codeSubmissions: [{
    language: String,
    code: String,
    submittedAt: { type: Date, default: Date.now },
    executionResults: [{
      testCaseIndex: Number,
      input: String,
      expectedOutput: String,
      actualOutput: String,
      passed: Boolean,
      executionTime: Number, // milliseconds
      memoryUsed: Number,    // bytes
      error: String
    }],
    totalTestCases: Number,
    passedTestCases: Number,
    score: Number
  }],
  
  // Scoring
  maxPoints: { type: Number, required: true },
  earnedPoints: { type: Number, default: 0 },
  
  // Timing
  timeSpent: { type: Number, default: 0 }, // seconds
  timeLimitSeconds: { type: Number },
  
  // Manual grading (for descriptive questions)
  manualGrade: {
    score: Number,
    feedback: String,
    gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Recruiter' },
    gradedAt: Date
  },
  
  // Flags
  isCorrect: { type: Boolean, default: false },
  needsManualReview: { type: Boolean, default: false },
  flaggedForCheating: { type: Boolean, default: false }
});

const testResultSchema = new mongoose.Schema({
  testId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Test', 
    required: true 
  },
  candidateId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Candidate', 
    required: true 
  },
  sessionId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'TestSession', 
    required: true 
  },
  assignmentId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'TestAssignment', 
    required: true 
  },
  
  // Results
  questionResults: [questionResultSchema],
  
  // Overall scoring
  totalPoints: { type: Number, required: true },
  earnedPoints: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  
  // Timing
  startedAt: { type: Date, required: true },
  submittedAt: { type: Date, required: true },
  totalTimeSpent: { type: Number, required: true }, // seconds
  
  // Status
  status: { 
    type: String, 
    enum: ['submitted', 'grading', 'graded', 'under_review'], 
    default: 'submitted' 
  },
  
  // Auto-grading results
  autoGradedAt: { type: Date },
  autoGradeScore: { type: Number },
  
  // Manual review
  manualReviewRequired: { type: Boolean, default: false },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Recruiter' },
  reviewedAt: { type: Date },
  reviewNotes: { type: String },
  
  // Security flags
  securityFlags: [{
    type: { type: String },
    severity: { type: String, enum: ['low', 'medium', 'high'] },
    description: String,
    timestamp: { type: Date, default: Date.now }
  }],
  
  // Ranking (calculated field)
  rank: { type: Number },
  percentile: { type: Number }
}, { timestamps: true });

// Indexes for performance
testResultSchema.index({ testId: 1, earnedPoints: -1 }); // For rankings
testResultSchema.index({ candidateId: 1, submittedAt: -1 });
testResultSchema.index({ status: 1, createdAt: -1 });
testResultSchema.index({ testId: 1, status: 1 });

export default mongoose.model("TestResult", testResultSchema);
