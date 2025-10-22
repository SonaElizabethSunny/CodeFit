import mongoose from "mongoose";

const questionBankSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['coding', 'mcq', 'descriptive', 'fill-blank'], 
    required: true 
  },
  
  // Categorization
  category: { 
    type: String, 
    enum: ['algorithms', 'data-structures', 'web-development', 'databases', 'system-design', 'general-programming', 'aptitude', 'logical-reasoning'],
    required: true 
  },
  subcategory: { type: String },
  tags: [String],
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  
  // Question content (same structure as Test question schema)
  choices: [String],
  correctAnswer: mongoose.Schema.Types.Mixed,
  allowedLanguages: [{ 
    type: String, 
    enum: ['javascript', 'python', 'java', 'cpp', 'c', 'go', 'rust', 'typescript'] 
  }],
  testCases: [{
    input: { type: String, required: true },
    expectedOutput: { type: String, required: true },
    isHidden: { type: Boolean, default: false },
    weight: { type: Number, default: 1 }
  }],
  starterCode: { type: Map, of: String },
  
  // Metadata
  points: { type: Number, default: 1 },
  timeLimitSeconds: { type: Number, default: 300 },
  
  // Usage statistics
  stats: {
    timesUsed: { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 },
    averageTime: { type: Number, default: 0 },
    successRate: { type: Number, default: 0 }
  },
  
  // Ownership and approval
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Recruiter' },
  isPublic: { type: Boolean, default: false },
  isApproved: { type: Boolean, default: false },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  
  // AI generation metadata (if applicable)
  generatedBy: { type: String, enum: ['human', 'ai', 'imported'] },
  generationPrompt: { type: String },
  aiModel: { type: String },
  
  // Version control
  version: { type: Number, default: 1 },
  parentQuestion: { type: mongoose.Schema.Types.ObjectId, ref: 'QuestionBank' }
}, { timestamps: true });

// Indexes for efficient searching
questionBankSchema.index({ category: 1, difficulty: 1 });
questionBankSchema.index({ type: 1, isPublic: 1 });
questionBankSchema.index({ tags: 1 });
questionBankSchema.index({ 'stats.successRate': -1 });
questionBankSchema.index({ createdBy: 1, createdAt: -1 });

// Text search index
questionBankSchema.index({ 
  title: 'text', 
  description: 'text', 
  tags: 'text' 
});

export default mongoose.model("QuestionBank", questionBankSchema);
