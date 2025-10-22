import mongoose from "mongoose";

const testSessionSchema = new mongoose.Schema({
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
  assignmentId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'TestAssignment', 
    required: true 
  },
  
  // Session management
  sessionToken: { type: String, required: true, unique: true },
  startedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  
  // Current state
  currentQuestionIndex: { type: Number, default: 0 },
  timeRemaining: { type: Number }, // in seconds
  
  // Security
  ipAddress: { type: String, required: true },
  userAgent: { type: String },
  
  // Activity tracking
  activities: [{
    type: { 
      type: String, 
      enum: ['question_viewed', 'answer_changed', 'code_run', 'tab_switch', 'focus_lost', 'copy_attempt', 'paste_attempt'] 
    },
    questionId: mongoose.Schema.Types.ObjectId,
    timestamp: { type: Date, default: Date.now },
    data: mongoose.Schema.Types.Mixed
  }],
  
  // Draft answers (auto-saved)
  draftAnswers: { type: Map, of: mongoose.Schema.Types.Mixed },
  
  // Final submission
  isSubmitted: { type: Boolean, default: false },
  submittedAt: { type: Date },
  finalAnswers: { type: Map, of: mongoose.Schema.Types.Mixed },
  
  // Status
  status: { 
    type: String, 
    enum: ['active', 'paused', 'completed', 'expired', 'terminated'], 
    default: 'active' 
  }
}, { timestamps: true });

// Indexes
testSessionSchema.index({ sessionToken: 1 });
testSessionSchema.index({ candidateId: 1, testId: 1 });
testSessionSchema.index({ expiresAt: 1 }); // For cleanup
testSessionSchema.index({ status: 1, expiresAt: 1 });

// Auto-expire sessions
testSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("TestSession", testSessionSchema);
