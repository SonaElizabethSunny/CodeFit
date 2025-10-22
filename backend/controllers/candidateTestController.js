import ManualTest from "../models/ManualTest.js";
import TestSubmission from "../models/TestSubmission.js";

const getCandidateId = (req) => {
  return req.candidate?._id?.toString() || req.candidate?.id?.toString() || req.user?.id?.toString() || null;
};

// Get Assigned Tests for Candidate
export const getAssignedTests = async (req, res) => {
  try {
    const candidateId = getCandidateId(req);

    if (!candidateId) {
      return res.status(401).json({
        success: false,
        message: "Candidate authentication required"
      });
    }

    // Find all tests assigned to this candidate
    const tests = await ManualTest.find({
      'assignedCandidates.candidateId': candidateId,
      status: 'published'
    }).populate('recruiterId', 'name email companyName');

    // Get submission status for each test
    const testsWithStatus = await Promise.all(
      tests.map(async (test) => {
        const assignment = test.assignedCandidates.find(
          a => a.candidateId.toString() === candidateId.toString()
        );

        const submission = await TestSubmission.findOne({
          testId: test._id,
          candidateId: candidateId
        });

        return {
          _id: test._id,
          title: test.title,
          description: test.description,
          duration: test.duration,
          totalMarks: test.totalMarks,
          instructions: test.instructions,
          recruiter: test.recruiterId,
          assignedAt: assignment?.assignedAt,
          status: assignment?.status || 'assigned',
          hasSubmission: !!submission,
          submissionStatus: submission?.status,
          submissionId: submission?._id,
          score: submission?.percentage,
          questionsCount: test.questions.length,
          codingQuestionsCount: test.codingQuestions.length
        };
      })
    );

    res.json({
      success: true,
      data: testsWithStatus
    });

  } catch (error) {
    console.error('Get assigned tests error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch assigned tests",
      error: error.message
    });
  }
};

// Start Test (Create submission record)
export const startTest = async (req, res) => {
  try {
    const { testId } = req.params;
    const candidateId = getCandidateId(req);

    if (!candidateId) {
      return res.status(401).json({
        success: false,
        message: "Candidate authentication required"
      });
    }

    // Verify test is assigned to candidate
    const test = await ManualTest.findOne({
      _id: testId,
      'assignedCandidates.candidateId': candidateId,
      status: 'published'
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found or not assigned to you"
      });
    }

    // Check if submission already exists
    let submission = await TestSubmission.findOne({ testId, candidateId });

    if (submission && submission.status === 'submitted') {
      return res.status(400).json({
        success: false,
        message: "Test already submitted"
      });
    }

    if (!submission) {
      // Create new submission
      submission = new TestSubmission({
        testId,
        candidateId,
        startTime: new Date(),
        totalPossibleMarks: test.totalMarks,
        status: 'in_progress'
      });

      await submission.save();

      // Update assignment status
      const assignment = test.assignedCandidates.find(
        a => a.candidateId.toString() === candidateId.toString()
      );
      if (assignment) {
        assignment.status = 'started';
        await test.save();
      }
    }

    // Return test data for candidate
    const testData = {
      _id: test._id,
      title: test.title,
      description: test.description,
      duration: test.duration,
      instructions: test.instructions,
      totalMarks: test.totalMarks,
      questions: test.questions.map(q => ({
        _id: q._id,
        title: q.title,
        description: q.description,
        type: q.type,
        marks: q.marks,
        options: q.options,
        // Don't send correct answer to candidate
        timeLimit: q.timeLimit
      })),
      codingQuestions: test.codingQuestions.map(q => ({
        _id: q._id,
        title: q.title,
        description: q.description,
        constraints: q.constraints,
        sampleInput: q.sampleInput,
        sampleOutput: q.sampleOutput,
        allowedLanguages: q.allowedLanguages,
        points: q.points,
        timeLimit: q.timeLimit,
        // Don't send test cases to candidate (only sample)
      })),
      submissionId: submission._id,
      startTime: submission.startTime,
      autoSaveData: submission.autoSaveData
    };

    res.json({
      success: true,
      message: "Test started successfully",
      data: testData
    });

  } catch (error) {
    console.error('Start test error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to start test",
      error: error.message
    });
  }
};

// Auto-save Test Progress
export const autoSaveTest = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { responses, codeSubmissions } = req.body;
    const candidateId = getCandidateId(req);

    if (!candidateId) {
      return res.status(401).json({
        success: false,
        message: "Candidate authentication required"
      });
    }

    const submission = await TestSubmission.findOne({
      _id: submissionId,
      candidateId: candidateId,
      status: 'in_progress'
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found or already completed"
      });
    }

    // Auto-save data
    await submission.autoSave({
      responses: responses || [],
      codeSubmissions: codeSubmissions || []
    });

    res.json({
      success: true,
      message: "Progress saved automatically"
    });

  } catch (error) {
    console.error('Auto-save error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to auto-save progress",
      error: error.message
    });
  }
};

// Get Test Submission Details
export const getSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const candidateId = getCandidateId(req);

    if (!candidateId) {
      return res.status(401).json({
        success: false,
        message: "Candidate authentication required"
      });
    }

    const submission = await TestSubmission.findOne({
      _id: submissionId,
      candidateId: candidateId
    }).populate('testId', 'title description duration totalMarks');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found"
      });
    }

    res.json({
      success: true,
      data: submission
    });

  } catch (error) {
    console.error('Get submission error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch submission",
      error: error.message
    });
  }
};

// Get Candidate's Test History
export const getTestHistory = async (req, res) => {
  try {
    const candidateId = getCandidateId(req);

    if (!candidateId) {
      return res.status(401).json({
        success: false,
        message: "Candidate authentication required"
      });
    }

    const submissions = await TestSubmission.findByCandidate(candidateId);

    res.json({
      success: true,
      data: submissions
    });

  } catch (error) {
    console.error('Get test history error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch test history",
      error: error.message
    });
  }
};
