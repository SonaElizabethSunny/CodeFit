import TestSession from "../models/TestSession.js";
import TestResult from "../models/TestResult.js";
import TestAssignment from "../models/TestAssignment.js";
import Test from "../models/Test.js";
import codeExecutionService from "../services/codeExecutionService.js";

// Submit entire test
export const submitTest = async (req, res) => {
  try {
    const { sessionToken, finalAnswers, antiCheatReport } = req.body;
    const candidateId = req.candidate._id;

    // Validate session
    const session = await TestSession.findOne({
      sessionToken,
      candidateId,
      status: 'active'
    }).populate('testId assignmentId');

    if (!session) {
      return res.status(401).json({ message: "Invalid or expired session" });
    }

    const test = session.testId;
    const assignment = session.assignmentId;

    // Mark session as completed
    session.status = 'completed';
    session.isSubmitted = true;
    session.submittedAt = new Date();
    session.finalAnswers = new Map(Object.entries(finalAnswers || {}));

    // Add anti-cheat data
    if (antiCheatReport) {
      session.activities.push({
        type: 'anti_cheat_report',
        timestamp: new Date(),
        data: antiCheatReport
      });
    }

    await session.save();

    // Process answers and calculate scores
    const questionResults = [];
    let totalEarnedPoints = 0;
    let totalMaxPoints = 0;

    for (const question of test.questions) {
      const questionId = question._id.toString();
      const answer = finalAnswers[questionId];
      
      if (!answer) {
        // No answer provided
        questionResults.push({
          questionId: question._id,
          questionType: question.type,
          answer: null,
          maxPoints: question.points,
          earnedPoints: 0,
          isCorrect: false,
          timeSpent: 0
        });
        totalMaxPoints += question.points;
        continue;
      }

      let earnedPoints = 0;
      let isCorrect = false;
      const maxPoints = question.points;
      totalMaxPoints += maxPoints;

      // Process based on question type
      if (question.type === 'coding') {
        // Execute code against all test cases (including hidden)
        try {
          const executionResult = await codeExecutionService.executeCode(
            answer.language,
            answer.code,
            question.testCases || []
          );

          // Calculate weighted score
          let totalWeight = 0;
          let earnedWeight = 0;

          executionResult.results.forEach((result, index) => {
            const testCase = question.testCases[index];
            const weight = testCase?.weight || 1;
            totalWeight += weight;
            
            if (result.passed) {
              earnedWeight += weight;
            }
          });

          earnedPoints = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * maxPoints) : 0;
          isCorrect = executionResult.overallSuccess;

          questionResults.push({
            questionId: question._id,
            questionType: question.type,
            answer: answer.code,
            codeSubmissions: [{
              language: answer.language,
              code: answer.code,
              submittedAt: new Date(),
              executionResults: executionResult.results,
              totalTestCases: executionResult.totalTestCases,
              passedTestCases: executionResult.passedTestCases,
              score: earnedPoints
            }],
            maxPoints,
            earnedPoints,
            isCorrect,
            timeSpent: answer.timeSpent || 0
          });

        } catch (error) {
          console.error('Code execution error:', error);
          questionResults.push({
            questionId: question._id,
            questionType: question.type,
            answer: answer.code,
            maxPoints,
            earnedPoints: 0,
            isCorrect: false,
            timeSpent: answer.timeSpent || 0,
            needsManualReview: true
          });
        }

      } else if (question.type === 'mcq') {
        // Multiple choice question
        const correctAnswer = question.correctAnswer;
        isCorrect = Array.isArray(correctAnswer) 
          ? JSON.stringify(answer.sort()) === JSON.stringify(correctAnswer.sort())
          : answer === correctAnswer;
        
        earnedPoints = isCorrect ? maxPoints : 0;

        questionResults.push({
          questionId: question._id,
          questionType: question.type,
          answer,
          maxPoints,
          earnedPoints,
          isCorrect,
          timeSpent: answer.timeSpent || 0
        });

      } else {
        // Descriptive or fill-blank questions - need manual review
        questionResults.push({
          questionId: question._id,
          questionType: question.type,
          answer,
          maxPoints,
          earnedPoints: 0, // Will be set during manual grading
          isCorrect: false,
          timeSpent: answer.timeSpent || 0,
          needsManualReview: true
        });
      }

      totalEarnedPoints += earnedPoints;
    }

    // Create test result
    const testResult = new TestResult({
      testId: test._id,
      candidateId,
      sessionId: session._id,
      assignmentId: assignment._id,
      questionResults,
      totalPoints: totalMaxPoints,
      earnedPoints: totalEarnedPoints,
      percentage: totalMaxPoints > 0 ? Math.round((totalEarnedPoints / totalMaxPoints) * 100) : 0,
      startedAt: session.startedAt,
      submittedAt: new Date(),
      totalTimeSpent: Math.floor((new Date() - session.startedAt) / 1000),
      status: questionResults.some(qr => qr.needsManualReview) ? 'under_review' : 'graded',
      autoGradedAt: new Date(),
      autoGradeScore: totalEarnedPoints,
      manualReviewRequired: questionResults.some(qr => qr.needsManualReview)
    });

    // Add security flags based on anti-cheat report
    if (antiCheatReport) {
      const riskLevel = antiCheatReport.riskLevel || 'none';
      if (riskLevel !== 'none') {
        testResult.securityFlags.push({
          type: 'anti_cheat_violation',
          severity: riskLevel,
          description: `Anti-cheat violations detected: ${JSON.stringify(antiCheatReport.summary)}`,
          timestamp: new Date()
        });
      }
    }

    await testResult.save();

    // Update assignment status
    await TestAssignment.findByIdAndUpdate(assignment._id, {
      status: 'completed',
      finalScore: totalEarnedPoints,
      completedAt: new Date(),
      timeSpent: testResult.totalTimeSpent
    });

    // Update test statistics
    await Test.findByIdAndUpdate(test._id, {
      $inc: { 'stats.totalCompleted': 1 },
      $push: { 'stats.scores': totalEarnedPoints }
    });

    // Calculate rank among all submissions for this test
    const betterScores = await TestResult.countDocuments({
      testId: test._id,
      earnedPoints: { $gt: totalEarnedPoints }
    });
    
    const totalSubmissions = await TestResult.countDocuments({ testId: test._id });
    const rank = betterScores + 1;
    const percentile = totalSubmissions > 1 ? Math.round(((totalSubmissions - rank) / (totalSubmissions - 1)) * 100) : 100;

    await TestResult.findByIdAndUpdate(testResult._id, {
      rank,
      percentile
    });

    // Update related job application with summary
    if (test.jobId && assignment?.candidateId) {
      const passThreshold = 60;
      await Application.findOneAndUpdate(
        {
          candidateId: assignment.candidateId,
          jobId: test.jobId
        },
        {
          $pull: {
            testResults: { testId: test._id }
          }
        }
      );

      await Application.findOneAndUpdate(
        {
          candidateId: assignment.candidateId,
          jobId: test.jobId
        },
        {
          $push: {
            testResults: {
              testId: test._id,
              type: test.type,
              score: totalEarnedPoints,
              maxScore: totalMaxPoints,
              percentage: testResult.percentage,
              status: testResult.percentage >= passThreshold ? 'passed' : 'failed',
              submittedAt: new Date()
            }
          }
        },
        { upsert: false }
      );
    }

    res.json({
      message: "Test submitted successfully",
      result: {
        score: totalEarnedPoints,
        maxScore: totalMaxPoints,
        percentage: testResult.percentage,
        rank,
        percentile,
        questionsCorrect: questionResults.filter(qr => qr.isCorrect).length,
        totalQuestions: questionResults.length,
        needsManualReview: testResult.manualReviewRequired,
        securityFlags: testResult.securityFlags.length > 0
      }
    });

  } catch (error) {
    console.error('Test submission error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get test results for candidate
export const getCandidateTestResult = async (req, res) => {
  try {
    const { testId } = req.params;
    const candidateId = req.candidate._id;

    const result = await TestResult.findOne({
      testId,
      candidateId
    }).populate('testId', 'title description showResults');

    if (!result) {
      return res.status(404).json({ message: "Test result not found" });
    }

    // Check if results should be shown
    if (!result.testId.showResults) {
      return res.json({
        message: "Results will be available after review",
        submitted: true,
        showResults: false
      });
    }

    res.json({
      result: {
        score: result.earnedPoints,
        maxScore: result.totalPoints,
        percentage: result.percentage,
        rank: result.rank,
        percentile: result.percentile,
        status: result.status,
        submittedAt: result.submittedAt,
        timeSpent: result.totalTimeSpent,
        questionResults: result.questionResults.map(qr => ({
          questionType: qr.questionType,
          earnedPoints: qr.earnedPoints,
          maxPoints: qr.maxPoints,
          isCorrect: qr.isCorrect,
          timeSpent: qr.timeSpent
        }))
      },
      showResults: true
    });

  } catch (error) {
    console.error('Get test result error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get detailed results for recruiter
export const getDetailedTestResults = async (req, res) => {
  try {
    const { testId } = req.params;
    const recruiterId = req.recruiter._id;

    // Verify test ownership
    const test = await Test.findOne({ _id: testId, postedBy: recruiterId });
    if (!test) {
      return res.status(404).json({ message: "Test not found or unauthorized" });
    }

    const results = await TestResult.find({ testId })
      .populate('candidateId', 'name email')
      .sort({ earnedPoints: -1, submittedAt: 1 });

    const analytics = {
      totalSubmissions: results.length,
      averageScore: results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.earnedPoints, 0) / results.length) : 0,
      highestScore: results.length > 0 ? Math.max(...results.map(r => r.earnedPoints)) : 0,
      lowestScore: results.length > 0 ? Math.min(...results.map(r => r.earnedPoints)) : 0,
      passRate: results.length > 0 ? Math.round((results.filter(r => r.percentage >= 60).length / results.length) * 100) : 0,
      averageTime: results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.totalTimeSpent, 0) / results.length / 60) : 0,
      needingReview: results.filter(r => r.manualReviewRequired).length,
      securityFlags: results.filter(r => r.securityFlags.length > 0).length
    };

    res.json({
      results: results.map(result => ({
        candidateId: result.candidateId._id,
        candidateName: result.candidateId.name,
        candidateEmail: result.candidateId.email,
        score: result.earnedPoints,
        maxScore: result.totalPoints,
        percentage: result.percentage,
        rank: result.rank,
        percentile: result.percentile,
        status: result.status,
        submittedAt: result.submittedAt,
        timeSpent: Math.round(result.totalTimeSpent / 60), // in minutes
        needsReview: result.manualReviewRequired,
        securityFlags: result.securityFlags.length,
        questionResults: result.questionResults.length
      })),
      analytics
    });

  } catch (error) {
    console.error('Get detailed results error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Manual grading for descriptive questions
export const manualGradeQuestion = async (req, res) => {
  try {
    const { resultId, questionId } = req.params;
    const { score, feedback } = req.body;
    const recruiterId = req.recruiter._id;

    const result = await TestResult.findById(resultId).populate('testId');
    
    if (!result) {
      return res.status(404).json({ message: "Test result not found" });
    }

    // Verify ownership
    if (result.testId.postedBy.toString() !== recruiterId.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    // Find and update the question result
    const questionResult = result.questionResults.id(questionId);
    if (!questionResult) {
      return res.status(404).json({ message: "Question result not found" });
    }

    // Update manual grade
    questionResult.manualGrade = {
      score: Math.min(score, questionResult.maxPoints),
      feedback,
      gradedBy: recruiterId,
      gradedAt: new Date()
    };
    
    questionResult.earnedPoints = questionResult.manualGrade.score;
    questionResult.isCorrect = questionResult.manualGrade.score === questionResult.maxPoints;
    questionResult.needsManualReview = false;

    // Recalculate total score
    const totalEarned = result.questionResults.reduce((sum, qr) => sum + qr.earnedPoints, 0);
    result.earnedPoints = totalEarned;
    result.percentage = Math.round((totalEarned / result.totalPoints) * 100);

    // Update status if all questions are graded
    const stillNeedsReview = result.questionResults.some(qr => qr.needsManualReview);
    if (!stillNeedsReview) {
      result.status = 'graded';
      result.reviewedBy = recruiterId;
      result.reviewedAt = new Date();
    }

    await result.save();

    res.json({
      message: "Question graded successfully",
      updatedScore: {
        questionScore: questionResult.earnedPoints,
        totalScore: result.earnedPoints,
        percentage: result.percentage
      }
    });

  } catch (error) {
    console.error('Manual grading error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get candidate's assigned tests
export const getCandidateAssignedTests = async (req, res) => {
  try {
    const candidateId = req.candidate._id;

    const assignments = await TestAssignment.find({
      candidateId,
      status: { $in: ['assigned', 'started'] }
    })
    .populate('testId', 'title description totalTimeMinutes type')
    .populate('jobId', 'title companyName')
    .sort({ assignedAt: -1 });

    const assignedTests = assignments.map(assignment => ({
      assignmentId: assignment._id,
      test: {
        id: assignment.testId._id,
        title: assignment.testId.title,
        description: assignment.testId.description,
        duration: assignment.testId.totalTimeMinutes,
        type: assignment.testId.type
      },
      job: {
        id: assignment.jobId._id,
        title: assignment.jobId.title,
        company: assignment.jobId.companyName
      },
      status: assignment.status,
      assignedAt: assignment.assignedAt,
      startWindow: assignment.startWindow,
      endWindow: assignment.endWindow,
      attemptsUsed: assignment.attemptsUsed,
      maxAttempts: assignment.maxAttempts,
      canStart: assignment.status === 'assigned' && 
                new Date() >= assignment.startWindow && 
                new Date() <= assignment.endWindow &&
                assignment.attemptsUsed < assignment.maxAttempts
    }));

    res.json({ assignedTests });

  } catch (error) {
    console.error('Get assigned tests error:', error);
    res.status(500).json({ message: error.message });
  }
};
