import mongoose from "mongoose";

const recruiterMessageSchema = new mongoose.Schema({
  recruiterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Recruiter',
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
  messageType: {
    type: String,
    enum: ['interview_invitation', 'document_request', 'general', 'rejection', 'offer'],
    default: 'general'
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true
  },
  interviewDetails: {
    date: { type: Date },
    time: { type: String },
    location: { type: String },
    type: { type: String, enum: ['in-person', 'video', 'phone'] },
    meetingLink: { type: String }
  },
  documentsRequired: [{
    type: String
  }],
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  }
}, {
  timestamps: true
});

// Indexes for performance
recruiterMessageSchema.index({ candidateId: 1, createdAt: -1 });
recruiterMessageSchema.index({ recruiterId: 1, createdAt: -1 });
recruiterMessageSchema.index({ jobId: 1 });
recruiterMessageSchema.index({ isRead: 1 });

export default mongoose.model("RecruiterMessage", recruiterMessageSchema);
