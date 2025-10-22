import mongoose from "mongoose";

const testCaseResultSchema = new mongoose.Schema({
  testCaseIndex: { type: Number, required: true },
  input: { type: String, required: true },
  expectedOutput: { type: String, required: true },
  actualOutput: { type: String },
  passed: { type: Boolean, required: true },
  executionTime: { type: Number }, // milliseconds
  memoryUsed: { type: Number }, // KB
  error: { type: String }
});

const questionSubmissionSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  code: { type: String, required: true },
  language: { type: String, required: true },
  
  // Execution results
  testCaseResults: [testCaseResultSchema],
  totalTestCases: { type: Number, required: true },
  passedTestCases: { type: Number, required: true },
  
  // Scoring
  maxMarks: { type: Number, required: true },
  earnedMarks: { type: Number, required: true },
  
  // Metadata
  submittedAt: { type: Date, default: Date.now },
  executionTime: { type: Number }, // Total execution time
  attempts: { type: Number, default: 1 }
});

const codingSubmissionSchema = new mongoose.Schema({
  // References
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true },
  testId: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingTest', required: true },
  
  // Submissions per question
  questionSubmissions: [questionSubmissionSchema],
  
  // Overall results
  totalMarks: { type: Number, required: true },
  earnedMarks: { type: Number, required: true },
  percentage: { type: Number, required: true },
  
  // Test session info
  startedAt: { type: Date, required: true },
  submittedAt: { type: Date },
  timeSpent: { type: Number }, // minutes
  
  // Security tracking
  tabSwitches: { type: Number, default: 0 },
  fullScreenExits: { type: Number, default: 0 },
  suspiciousActivity: [{ 
    type: { type: String },
    timestamp: { type: Date, default: Date.now },
    details: { type: String }
  }],
  
  // Status
  status: { 
    type: String, 
    enum: ['in_progress', 'submitted', 'auto_submitted', 'disqualified'], 
    default: 'in_progress' 
  },
  
  // Final evaluation
  rank: { type: Number },
  feedback: { type: String }
}, {
  timestamps: true
});

// Methods
codingSubmissionSchema.methods.calculateScore = function() {
  let totalEarned = 0;
  let totalMax = 0;
  
  this.questionSubmissions.forEach(submission => {
    totalEarned += submission.earnedMarks;
    totalMax += submission.maxMarks;
  });
  
  this.earnedMarks = totalEarned;
  this.totalMarks = totalMax;
  this.percentage = totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;
  
  return this.percentage;
};

codingSubmissionSchema.methods.addSuspiciousActivity = function(type, details) {
  this.suspiciousActivity.push({
    type,
    details,
    timestamp: new Date()
  });
  
  // Auto-disqualify if too many violations
  if (type === 'tab_switch' && this.tabSwitches > 5) {
    this.status = 'disqualified';
  }
  if (type === 'fullscreen_exit' && this.fullScreenExits > 3) {
    this.status = 'disqualified';
  }
};

// Indexes
codingSubmissionSchema.index({ candidateId: 1, testId: 1 }, { unique: true });
codingSubmissionSchema.index({ testId: 1, percentage: -1 });
codingSubmissionSchema.index({ candidateId: 1, submittedAt: -1 });

export default mongoose.model("CodingSubmission", codingSubmissionSchema);
