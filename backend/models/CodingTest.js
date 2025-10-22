import mongoose from "mongoose";

const testCaseSchema = new mongoose.Schema({
  input: { type: String, required: true },
  expectedOutput: { type: String, required: true },
  isHidden: { type: Boolean, default: true }
});

const codingQuestionSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  languagesAllowed: [{ type: String, required: true }], // ['python', 'java', 'cpp', 'javascript']
  sampleInput: { type: String, required: true },
  sampleOutput: { type: String, required: true },
  testCases: [testCaseSchema],
  marks: { type: Number, required: true, default: 10 },
  timeLimit: { type: Number, default: 2 }, // seconds
  memoryLimit: { type: Number, default: 128 } // MB
});

const codingTestSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  
  // Scheduling
  duration: { type: Number, required: true }, // minutes
  startDateTime: { type: Date, required: true },
  endDateTime: { type: Date, default: null },
  
  // Status
  status: { 
    type: String, 
    enum: ['upcoming', 'live', 'completed'], 
    default: 'upcoming' 
  },
  
  // Questions
  questions: [codingQuestionSchema],
  
  // Settings
  allowedLanguages: [{ type: String }], // Global allowed languages
  maxAttempts: { type: Number, default: 1 },
  showResults: { type: Boolean, default: false },
  
  // Security
  fullScreenRequired: { type: Boolean, default: true },
  tabSwitchLimit: { type: Number, default: 3 },
  copyPasteDisabled: { type: Boolean, default: true },
  
  // Metadata
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Recruiter', required: true },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  
  // Stats
  totalMarks: { type: Number, default: 0 },
  participantCount: { type: Number, default: 0 }
}, {
  timestamps: true
});

// Virtual methods for status calculation
codingTestSchema.methods.getCurrentStatus = function() {
  const now = new Date();
  const start = new Date(this.startDateTime);
  const end = new Date(this.endDateTime);
  
  if (now < start) {
    return 'upcoming';
  } else if (now >= start && now <= end) {
    return 'live';
  } else {
    return 'completed';
  }
};

codingTestSchema.methods.isAccessible = function() {
  return this.getCurrentStatus() === 'live';
};

codingTestSchema.methods.getTimeUntilStart = function() {
  const now = new Date();
  const start = new Date(this.startDateTime);
  return Math.max(0, start.getTime() - now.getTime());
};

codingTestSchema.methods.getTimeRemaining = function() {
  const now = new Date();
  const end = new Date(this.endDateTime);
  return Math.max(0, end.getTime() - now.getTime());
};

// Pre-save middleware
codingTestSchema.pre('save', function(next) {
  // Auto-calculate endDateTime if not provided
  if (!this.endDateTime && this.startDateTime && this.duration) {
    this.endDateTime = new Date(this.startDateTime.getTime() + (this.duration * 60 * 1000));
  }
  
  // Calculate total marks
  this.totalMarks = this.questions.reduce((total, question) => total + question.marks, 0);
  
  // Update status
  this.status = this.getCurrentStatus();
  
  next();
});

// Indexes for performance
codingTestSchema.index({ createdBy: 1, createdAt: -1 });
codingTestSchema.index({ startDateTime: 1, endDateTime: 1 });
codingTestSchema.index({ status: 1 });
codingTestSchema.index({ jobId: 1 });

export default mongoose.model("CodingTest", codingTestSchema);
