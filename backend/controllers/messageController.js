import RecruiterMessage from '../models/RecruiterMessage.js';
import Candidate from '../models/Candidate.js';
import Job from '../models/Job.js';

// Recruiter: Send message to candidate
export const sendMessageToCandidate = async (req, res) => {
  try {
    console.log('📧 Sending message to candidate...');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    const {
      candidateId,
      jobId,
      messageType,
      subject,
      message,
      interviewDetails,
      documentsRequired,
      priority
    } = req.body;

    const recruiterId = req.recruiter._id;
    console.log('Recruiter ID:', recruiterId);

    // Validate required fields
    if (!candidateId || !jobId || !subject || !message) {
      console.log('❌ Missing required fields');
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: candidateId, jobId, subject, and message are required'
      });
    }

    // Validate candidate exists
    console.log('Checking candidate:', candidateId);
    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      console.log('❌ Candidate not found:', candidateId);
      return res.status(404).json({
        success: false,
        message: 'Candidate not found'
      });
    }
    console.log('✅ Candidate found:', candidate.name);

    // Validate job exists and belongs to recruiter
    console.log('Checking job:', jobId);
    const job = await Job.findById(jobId);
    if (!job) {
      console.log('❌ Job not found:', jobId);
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }
    console.log('✅ Job found:', job.title);
    console.log('Job recruiter ID:', job.recruiter);

    // Check if job belongs to recruiter (field is 'recruiter' not 'postedBy')
    if (job.recruiter.toString() !== recruiterId.toString()) {
      console.log('❌ Not authorized - job recruiter:', job.recruiter, 'vs recruiter:', recruiterId);
      return res.status(403).json({
        success: false,
        message: 'Not authorized to send messages for this job'
      });
    }
    console.log('✅ Authorization passed');

    // Create message
    const newMessage = await RecruiterMessage.create({
      recruiterId,
      candidateId,
      jobId,
      messageType: messageType || 'general',
      subject,
      message,
      interviewDetails: interviewDetails || {},
      documentsRequired: documentsRequired || [],
      priority: priority || 'medium'
    });

    // Populate references
    await newMessage.populate([
      { path: 'recruiterId', select: 'name email companyName' },
      { path: 'candidateId', select: 'name email' },
      { path: 'jobId', select: 'title' }
    ]);

    console.log(`✅ Message sent from recruiter ${recruiterId} to candidate ${candidateId} for job ${jobId}`);

    res.status(201).json({
      success: true,
      data: newMessage,
      message: 'Message sent successfully'
    });

  } catch (error) {
    console.error('❌ Error sending message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message
    });
  }
};

// Recruiter: Get all messages sent by recruiter
export const getRecruiterMessages = async (req, res) => {
  try {
    const recruiterId = req.recruiter._id;
    const { jobId, candidateId } = req.query;

    const filter = { recruiterId };
    if (jobId) filter.jobId = jobId;
    if (candidateId) filter.candidateId = candidateId;

    const messages = await RecruiterMessage.find(filter)
      .populate('candidateId', 'name email')
      .populate('jobId', 'title')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: messages
    });

  } catch (error) {
    console.error('❌ Error fetching recruiter messages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: error.message
    });
  }
};

// Candidate: Get all messages received
export const getCandidateMessages = async (req, res) => {
  try {
    const candidateId = req.candidate._id;
    const { jobId, unreadOnly } = req.query;

    const filter = { candidateId };
    if (jobId) filter.jobId = jobId;
    if (unreadOnly === 'true') filter.isRead = false;

    const messages = await RecruiterMessage.find(filter)
      .populate('recruiterId', 'name email companyName')
      .populate('jobId', 'title company')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: messages,
      unreadCount: messages.filter(m => !m.isRead).length
    });

  } catch (error) {
    console.error('❌ Error fetching candidate messages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: error.message
    });
  }
};

// Candidate: Mark message as read
export const markMessageAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const candidateId = req.candidate._id;

    const message = await RecruiterMessage.findOne({
      _id: messageId,
      candidateId
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    if (!message.isRead) {
      message.isRead = true;
      message.readAt = new Date();
      await message.save();
    }

    res.json({
      success: true,
      data: message
    });

  } catch (error) {
    console.error('❌ Error marking message as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark message as read',
      error: error.message
    });
  }
};

// Recruiter: Delete message
export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const recruiterId = req.recruiter._id;

    const message = await RecruiterMessage.findOne({
      _id: messageId,
      recruiterId
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    await message.deleteOne();

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });

  } catch (error) {
    console.error('❌ Error deleting message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete message',
      error: error.message
    });
  }
};

// Get message statistics for recruiter
export const getMessageStats = async (req, res) => {
  try {
    const recruiterId = req.recruiter._id;

    const totalSent = await RecruiterMessage.countDocuments({ recruiterId });
    const totalRead = await RecruiterMessage.countDocuments({ recruiterId, isRead: true });
    const totalUnread = totalSent - totalRead;

    const messagesByType = await RecruiterMessage.aggregate([
      { $match: { recruiterId: recruiterId } },
      { $group: { _id: '$messageType', count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      data: {
        totalSent,
        totalRead,
        totalUnread,
        messagesByType
      }
    });

  } catch (error) {
    console.error('❌ Error fetching message stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch message statistics',
      error: error.message
    });
  }
};
