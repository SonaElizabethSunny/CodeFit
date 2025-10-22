// backend/models/Test.js
import mongoose from "mongoose";

const testCaseSchema = new mongoose.Schema({
  input: { type: String, required: true },
  expectedOutput: { type: String, required: true },
  isHidden: { type: Boolean, default: false },
  weight: { type: Number, default: 1 }
});

const questionSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['coding', 'mcq', 'descriptive', 'fill-blank'], 
    required: true 
  },
  // For MCQ questions
  choices: [String],
  correctAnswer: mongoose.Schema.Types.Mixed, // Can be string, array, or number
  
  // For coding questions
  allowedLanguages: [{ 
    type: String, 
    enum: ['javascript', 'python', 'java', 'cpp', 'c', 'go', 'rust', 'typescript'] 
  }],
  testCases: [testCaseSchema],
  starterCode: { type: Map, of: String }, // Language -> starter code
  
  // Common fields
  points: { type: Number, default: 1 },
  timeLimitSeconds: { type: Number, default: 300 }, // 5 minutes default
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  tags: [String]
});

const testSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  questions: [questionSchema],
  
  // Timing & Scheduling
  totalTimeMinutes: { type: Number, required: true },
  startDateTime: { type: Date, required: true }, // When test becomes available
  endDateTime: { type: Date, required: true }, // When test expires
  perQuestionTime: { type: Boolean, default: false },
  
  // Test Status (computed based on current time)
  status: { 
    type: String, 
    enum: ['upcoming', 'live', 'completed'], 
    default: 'upcoming' 
  },
  
  // Access control
  visibility: { type: String, enum: ['private', 'public'], default: 'private' },
  allowedAttempts: { type: Number, default: 1 },
  
  // Metadata
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Recruiter', required: true },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  type: { type: String, enum: ['technical', 'aptitude', 'mixed'], default: 'aptitude' },
  
  // Settings
  antiCheat: {
    restrictCopyPaste: { type: Boolean, default: true },
    detectTabSwitch: { type: Boolean, default: true },
    maxTabSwitches: { type: Number, default: 3 },
    requireWebcam: { type: Boolean, default: false }
  },
  
  // Auto-grading settings
  autoGrade: { type: Boolean, default: true },
  showResults: { type: Boolean, default: true },
  
  // Statistics
  stats: {
    totalAssigned: { type: Number, default: 0 },
    totalStarted: { type: Number, default: 0 },
    totalCompleted: { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 }
  }
}, { timestamps: true });

// Virtual method to calculate current status based on time
testSchema.methods.getCurrentStatus = function() {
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

// Method to check if test is accessible to candidates
testSchema.methods.isAccessible = function() {
  return this.getCurrentStatus() === 'live';
};

// Method to get time remaining until start (in milliseconds)
testSchema.methods.getTimeUntilStart = function() {
  const now = new Date();
  const start = new Date(this.startDateTime);
  return Math.max(0, start.getTime() - now.getTime());
};

// Method to get time remaining in test (in milliseconds)
testSchema.methods.getTimeRemaining = function() {
  const now = new Date();
  const end = new Date(this.endDateTime);
  return Math.max(0, end.getTime() - now.getTime());
};

// Pre-save middleware to auto-calculate endDateTime if not provided
testSchema.pre('save', function(next) {
  // Auto-calculate endDateTime if not provided
  if (!this.endDateTime && this.startDateTime && this.totalTimeMinutes) {
    this.endDateTime = new Date(this.startDateTime.getTime() + (this.totalTimeMinutes * 60 * 1000));
  }
  
  // Update status based on current time
  this.status = this.getCurrentStatus();
  
  next();
});

// Add indexes for performance
testSchema.index({ postedBy: 1, createdAt: -1 });
testSchema.index({ jobId: 1 });
testSchema.index({ startDateTime: 1, endDateTime: 1 });
testSchema.index({ status: 1 });
testSchema.index({ 'questions.type': 1 });

export default mongoose.model("Test", testSchema);
