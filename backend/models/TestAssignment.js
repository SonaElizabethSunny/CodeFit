import mongoose from "mongoose";

const testAssignmentSchema = new mongoose.Schema({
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
  jobId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Job', 
    required: true 
  },
  recruiterId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Recruiter', 
    required: true 
  },
  
  // Assignment details
  assignedAt: { type: Date, default: Date.now },
  startWindow: { type: Date }, // When candidate can start
  endWindow: { type: Date },   // When candidate must finish by
  
  // Status tracking
  status: { 
    type: String, 
    enum: ['assigned', 'started', 'completed', 'expired', 'disqualified'], 
    default: 'assigned' 
  },
  
  // Attempt tracking
  attemptsUsed: { type: Number, default: 0 },
  maxAttempts: { type: Number, default: 1 },
  
  // Security tracking
  ipAddresses: [String],
  tabSwitches: { type: Number, default: 0 },
  suspiciousActivity: [{
    type: { type: String },
    timestamp: { type: Date, default: Date.now },
    details: mongoose.Schema.Types.Mixed
  }],
  
  // Results
  finalScore: { type: Number },
  completedAt: { type: Date },
  timeSpent: { type: Number }, // in seconds
  
  // Notifications
  remindersSent: { type: Number, default: 0 },
  lastReminderAt: { type: Date }
}, { timestamps: true });

// Compound indexes for efficient queries
testAssignmentSchema.index({ candidateId: 1, jobId: 1 });
testAssignmentSchema.index({ testId: 1, status: 1 });
testAssignmentSchema.index({ recruiterId: 1, createdAt: -1 });
testAssignmentSchema.index({ endWindow: 1, status: 1 }); // For cleanup jobs

export default mongoose.model("TestAssignment", testAssignmentSchema);
