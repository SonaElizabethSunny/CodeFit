import Test from "../models/Test.js";
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import CodingSubmission from "../models/CodingSubmission.js";
import CodingTest from "../models/CodingTest.js";

// Create test (Recruiter)
export const createTest = async (req, res) => {
  console.log('🧪 Test creation request received');
  console.log('Request body:', JSON.stringify(req.body, null, 2));
  console.log('Recruiter ID:', req.recruiter?._id);

  try {
    const { 
      title, 
      description, 
      type, 
      questions, 
      totalTimeMinutes, 
      durationMinutes,
      startDateTime,
      endDateTime,
      visibility,
      jobId 
    } = req.body;
    
    // Use totalTimeMinutes if provided, fallback to durationMinutes
    const timeMinutes = totalTimeMinutes || durationMinutes;
    
    if (!timeMinutes) {
      return res.status(400).json({ 
        success: false,
        message: "Test duration is required (totalTimeMinutes or durationMinutes)" 
      });
    }

    if (!startDateTime) {
      return res.status(400).json({ 
        success: false,
        message: "Test start date and time is required" 
      });
    }

    // Validate start time is in the future
    const startDate = new Date(startDateTime);
    const now = new Date();
    
    if (startDate <= now) {
      return res.status(400).json({ 
        success: false,
        message: "Test start time must be in the future" 
      });
    }

    // Validate jobId if provided
    if (jobId) {
      const job = await Job.findById(jobId);
      if (!job) {
        return res.status(400).json({ 
          success: false,
          message: "Job not found" 
        });
      }
      
      // Verify the job belongs to this recruiter
      if (job.recruiter.toString() !== req.recruiter._id.toString()) {
        return res.status(403).json({ 
          success: false,
          message: "You can only create tests for your own jobs" 
        });
      }
    }

    const testData = {
      title,
      description,
      type: type || 'aptitude',
      questions,
      totalTimeMinutes: timeMinutes,
      startDateTime: startDate,
      endDateTime: endDateTime ? new Date(endDateTime) : null, // Will be auto-calculated if not provided
      visibility: visibility || 'private',
      jobId,
      postedBy: req.recruiter._id
    };

    console.log('Creating test with data:', JSON.stringify(testData, null, 2));
    
    const test = await Test.create(testData);

    console.log('✅ Test created successfully:', test._id);
    res.status(201).json({
      success: true,
      data: test
    });
  } catch (error) {
    console.error('❌ Test creation error:', error);
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
};

// Get all tests created by recruiter
export const getRecruiterTests = async (req, res) => {
  console.log('🔍 Fetching tests for recruiter:', req.recruiter?._id);
  try {
    const tests = await Test.find({ postedBy: req.recruiter._id })
      .sort({ createdAt: -1 });
    console.log('📋 Found tests:', tests.length);
    console.log('Tests:', tests.map(t => ({ id: t._id, title: t.title })));
    res.json({
      success: true,
      data: tests
    });
  } catch (error) {
    console.error('❌ Error fetching tests:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

// Get full test details for recruiter editing
export const getRecruiterTestById = async (req, res) => {
  try {
    const { testId } = req.params;
    const test = await Test.findById(testId);

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found"
      });
    }

    if (test.postedBy.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this test"
      });
    }

    res.json({
      success: true,
      data: test
    });
  } catch (error) {
    console.error('❌ Error fetching recruiter test:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Update test (Recruiter)
export const updateTest = async (req, res) => {
  try {
    const { testId } = req.params;
    const {
      title,
      description,
      type,
      questions,
      totalTimeMinutes,
      startDateTime,
      endDateTime,
      visibility,
      jobId
    } = req.body;

    const test = await Test.findById(testId);

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found"
      });
    }

    if (test.postedBy.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this test"
      });
    }

    if (jobId) {
      const job = await Job.findById(jobId);
      if (!job) {
        return res.status(400).json({
          success: false,
          message: "Job not found"
        });
      }

      if (job.recruiter.toString() !== req.recruiter._id.toString()) {
        return res.status(403).json({
          success: false,
          message: "You can only assign tests to your own jobs"
        });
      }

      test.jobId = jobId;
    }

    if (title !== undefined) test.title = title;
    if (description !== undefined) test.description = description;
    if (type !== undefined) test.type = type;
    if (visibility !== undefined) test.visibility = visibility;

    if (Array.isArray(questions)) {
      test.questions = questions;
    }

    if (totalTimeMinutes !== undefined) {
      test.totalTimeMinutes = Number(totalTimeMinutes);
    }

    if (startDateTime) {
      test.startDateTime = new Date(startDateTime);
    }

    if (endDateTime) {
      test.endDateTime = new Date(endDateTime);
    } else if (totalTimeMinutes !== undefined && test.startDateTime) {
      const durationMs = Number(totalTimeMinutes) * 60 * 1000;
      test.endDateTime = new Date(test.startDateTime.getTime() + durationMs);
    }

    await test.save();

    res.json({
      success: true,
      data: test
    });
  } catch (error) {
    console.error('❌ Error updating test:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get test by ID (for candidates to take) - WITH ACCESS CONTROL
export const getTestById = async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ 
        success: false,
        message: "Test not found" 
      });
    }

    // Get current status
    const currentStatus = test.getCurrentStatus();
    const timeUntilStart = test.getTimeUntilStart();
    const timeRemaining = test.getTimeRemaining();

    // Base test info (always available)
    const baseTestInfo = {
      _id: test._id,
      title: test.title,
      description: test.description,
      totalTimeMinutes: test.totalTimeMinutes,
      startDateTime: test.startDateTime,
      endDateTime: test.endDateTime,
      type: test.type,
      status: currentStatus,
      timeUntilStart,
      timeRemaining
    };

    // Access control logic
    if (currentStatus === 'upcoming') {
      // Test hasn't started yet - only show basic info
      return res.json({
        success: true,
        data: {
          ...baseTestInfo,
          message: "Test has not started yet",
          canStart: false
        }
      });
    } else if (currentStatus === 'completed') {
      // Test has ended
      return res.json({
        success: true,
        data: {
          ...baseTestInfo,
          message: "Test has ended",
          canStart: false
        }
      });
    } else {
      // Test is live - show questions but remove correct answers
      const testForCandidate = {
        ...baseTestInfo,
        questions: test.questions.map(q => ({
          title: q.title,
          description: q.description,
          choices: q.choices,
          type: q.type,
          points: q.points,
          _id: q._id
        })),
        canStart: true,
        message: "Test is live - you can start now"
      };

      return res.json({
        success: true,
        data: testForCandidate
      });
    }
  } catch (error) {
    console.error('❌ Get test error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

// Submit test answers
export const submitTestAnswers = async (req, res) => {
  try {
    const { testId } = req.params;
    const { answers } = req.body;
    const candidateId = req.candidate._id;

    const test = await Test.findById(testId);
    if (!test) return res.status(404).json({ message: "Test not found" });

    // Calculate score
    let totalScore = 0;
    let maxScore = 0;
    const results = [];

    test.questions.forEach((question, index) => {
      maxScore += question.points;
      const userAnswer = answers[index];
      const isCorrect = question.correctAnswer === userAnswer;
      
      if (isCorrect) {
        totalScore += question.points;
      }

      results.push({
        questionId: question._id,
        question: question.title,
        questionPrompt: question.description,
        userAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect,
        points: isCorrect ? question.points : 0
      });
    });

    const scorePercentage = (totalScore / maxScore) * 100;

    // Create test result
    const testResult = {
      testId,
      candidateId,
      answers,
      results,
      totalScore,
      maxScore,
      scorePercentage,
      submittedAt: new Date()
    };

    // Update application if this test is linked to a job application
    if (test.jobId) {
      const isTechnical = test.type === 'technical';
      const isAptitude = test.type === 'aptitude';

      const passThreshold = 60;
      await Application.findOneAndUpdate(
        { jobId: test.jobId, candidateId },
        {
          $set: {
            ...(isAptitude && { "stageStatus.aptitudeTest": true }),
            ...(isTechnical && { "stageStatus.technicalTest": true })
          },
          $pull: {
            testResults: { testId }
          }
        },
        { upsert: false }
      );

      await Application.findOneAndUpdate(
        { jobId: test.jobId, candidateId },
        {
          $push: {
            testResults: {
              testId,
              type: test.type,
              score: totalScore,
              maxScore,
              percentage: scorePercentage,
              status: scorePercentage >= passThreshold ? 'passed' : 'failed',
              submittedAt: new Date()
            }
          }
        },
        { upsert: false }
      );

      await Job.updateOne(
        { _id: test.jobId, "applicants.candidate": candidateId },
        {
          $set: {
            ...(isTechnical && {
              "applicants.$.technicalScore": totalScore,
              "applicants.$.technicalMaxScore": maxScore
            }),
            ...(isAptitude && {
              "applicants.$.aptitudeScore": totalScore,
              "applicants.$.aptitudeMaxScore": maxScore
            })
          }
        }
      );
    }

    res.json({
      message: "Test submitted successfully",
      score: totalScore,
      maxScore,
      percentage: scorePercentage,
      results: results.map(r => ({
        question: r.question,
        isCorrect: r.isCorrect,
        points: r.points
      }))
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get test results (Recruiter)
export const getTestResults = async (req, res) => {
  try {
    const { testId } = req.params;
    
    const test = await Test.findById(testId);
    if (!test) return res.status(404).json({ message: "Test not found" });

    // Check if recruiter owns this test
    if (test.postedBy.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Get all applications that have results recorded for this specific test
    const applications = await Application.find({
      jobId: test.jobId,
      "testResults.testId": testId
    }).populate("candidateId", "name email");

    const results = applications.reduce((acc, app) => {
      const testResult = app.testResults.find(
        result => result.testId?.toString() === testId
      );

      if (!testResult) {
        return acc;
      }

      const score = testResult.score ?? 0;
      const maxScore = testResult.maxScore ?? test.questions.reduce((sum, question) => sum + (question.points || 0), 0);
      const percentage = testResult.percentage ?? (maxScore ? (score / maxScore) * 100 : 0);

      acc.push({
        candidateId: app.candidateId?._id,
        candidateName: app.candidateId?.name || "Unknown Candidate",
        candidateEmail: app.candidateId?.email || "",
        score,
        maxScore,
        percentage,
        submittedAt: testResult.submittedAt,
        status: "completed",
        answers: (testResult.results || []).map(result => ({
          questionId: result.questionId,
          question: result.question,
          questionPrompt: result.questionPrompt,
          userAnswer: result.userAnswer,
          correctAnswer: result.correctAnswer,
          isCorrect: result.isCorrect,
          points: result.points
        })),
        stageStatus: app.stageStatus,
        applicationId: app._id
      });

      return acc;
    }, []);

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Assign test to candidates (Recruiter)
export const assignTestToCandidates = async (req, res) => {
  try {
    const { testId } = req.params;
    const { candidateIds, jobId } = req.body;

    const test = await Test.findById(testId);
    if (!test) return res.status(404).json({ message: "Test not found" });

    // Check if recruiter owns this test
    if (test.postedBy.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Update applications to include test assignment
    const updateResult = await Application.updateMany(
      { 
        jobId,
        candidateId: { $in: candidateIds }
      },
      { 
        assignedTest: testId,
        $set: { "stageStatus.testAssigned": true }
      }
    );

    // Update test stats for total assigned
    await Test.findByIdAndUpdate(testId, {
      $inc: { 'stats.totalAssigned': candidateIds.length }
    });

    res.json({
      success: true,
      message: "Test assigned to candidates successfully",
      data: {
        assignedCount: updateResult.modifiedCount || 0
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get candidate's assigned tests
export const getCandidateTests = async (req, res) => {
  try {
    const candidateId = req.candidate._id;
    
    const applications = await Application.find({
      candidateId,
      assignedTest: { $exists: true }
    }).populate("assignedTest").populate("jobId", "title");

    const tests = applications.map(app => ({
      test: app.assignedTest,
      job: app.jobId,
      completed: !!app.testResults,
      score: app.testResults?.scorePercentage || null
    }));

    res.json(tests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete test (Recruiter)
export const deleteTest = async (req, res) => {
  console.log('🗑️ Delete test request for:', req.params.testId);
  try {
    const { testId } = req.params;
    const recruiterId = req.recruiter._id;

    // Find and delete the test, ensuring it belongs to the recruiter
    const deletedTest = await Test.findOneAndDelete({
      _id: testId,
      postedBy: recruiterId
    });

    if (!deletedTest) {
      return res.status(404).json({
        success: false,
        message: "Test not found or you don't have permission to delete it"
      });
    }

    console.log('✅ Test deleted successfully:', deletedTest.title);
    res.json({
      success: true,
      message: "Test deleted successfully",
      data: { deletedTestId: testId }
    });
  } catch (error) {
    console.error('❌ Delete test error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to delete test",
      error: error.message
    });
  }
};

// Get test results by candidate and job (for dashboard display)
export const getTestResultsByCandidateAndJob = async (req, res) => {
  try {
    const { candidateId, jobId } = req.query;

    if (!candidateId || !jobId) {
      return res.status(400).json({ 
        message: "candidateId and jobId are required" 
      });
    }

    console.log(`📊 Fetching test results for candidate ${candidateId} and job ${jobId}`);
    console.log(`📊 CandidateId type: ${typeof candidateId}, JobId type: ${typeof jobId}`);

    const results = [];

    // 1. Fetch aptitude test results from Application model
    const application = await Application.findOne({ 
      candidateId, 
      jobId 
    });
    
    console.log(`📋 Application found: ${!!application}`);

    if (application && application.testResults && application.testResults.length > 0) {
      application.testResults.forEach(testResult => {
        results.push({
          type: testResult.type || 'aptitude',
          testId: testResult.testId,
          score: testResult.score || 0,
          maxScore: testResult.maxScore || 0,
          percentage: testResult.percentage || 0,
          status: testResult.status || 'completed',
          submittedAt: testResult.submittedAt
        });
      });
    }

    // 2. Fetch coding test results from CodingSubmission model
    // First, get all coding submissions for this candidate
    const allCodingSubmissions = await CodingSubmission.find({ candidateId })
      .populate('testId', 'title jobId totalMarks');
    
    console.log(`📝 Found ${allCodingSubmissions.length} coding submissions for candidate`);
    
    let jobLinkedSubmissions = [];
    let unlinkedSubmissions = [];
    
    // Separate submissions into job-linked and unlinked
    for (const submission of allCodingSubmissions) {
      console.log(`🔍 Checking submission - testId exists: ${!!submission.testId}`);
      
      if (!submission.testId) {
        console.log(`⚠️ Skipping submission - test was deleted`);
        continue; // Skip if test was deleted
      }
      
      console.log(`🔍 Submission details:`, {
        testTitle: submission.testId.title,
        testJobId: submission.testId.jobId?.toString(),
        targetJobId: jobId.toString(),
        earnedMarks: submission.earnedMarks,
        totalMarks: submission.totalMarks,
        percentage: submission.percentage
      });
      
      const submissionData = {
        type: 'technical',
        testId: submission.testId._id,
        testTitle: submission.testId.title,
        score: submission.earnedMarks || 0,
        maxScore: submission.totalMarks || 0,
        percentage: submission.percentage || 0,
        status: submission.status === 'submitted' ? 'passed' : submission.status,
        submittedAt: submission.submittedAt
      };
      
      // Check if this submission's test is linked to the current job
      if (submission.testId.jobId && 
          submission.testId.jobId.toString() === jobId.toString()) {
        console.log(`✅ MATCH! Adding job-linked coding test result: ${submission.earnedMarks}/${submission.totalMarks}`);
        jobLinkedSubmissions.push(submissionData);
      } else if (!submission.testId.jobId) {
        // Test not linked to any job - might be relevant
        console.log(`⚠️ Found unlinked coding test submission: ${submission.testId.title}`);
        unlinkedSubmissions.push(submissionData);
      } else {
        console.log(`❌ NO MATCH - Test linked to different job: ${submission.testId.jobId}`);
      }
    }
    
    // Add job-linked submissions first
    results.push(...jobLinkedSubmissions);
    
    // If no job-linked coding tests found, include unlinked ones
    // This helps when tests were created but not properly linked to jobs
    if (jobLinkedSubmissions.length === 0 && unlinkedSubmissions.length > 0) {
      console.log(`📌 No job-linked coding tests found. Including ${unlinkedSubmissions.length} unlinked test(s)`);
      results.push(...unlinkedSubmissions);
    }

    console.log(`✅ Found ${results.length} total test results (aptitude + technical)`);
    res.json(results);

  } catch (error) {
    console.error('❌ Error fetching test results:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get candidate's completed tests history
export const getCandidateTestHistory = async (req, res) => {
  try {
    const candidateId = req.candidate._id;
    
    // Get all applications with test results for this candidate
    const applications = await Application.find({
      candidateId: candidateId,
      'testResults': { $exists: true, $ne: [] }
    })
    .populate('jobId', 'title company')
    .populate({
      path: 'jobId',
      populate: {
        path: 'company',
        select: 'name'
      }
    })
    .sort({ updatedAt: -1 });

    // Extract test results and enrich with test details
    const allResults = [];
    
    for (const app of applications) {
      if (app.testResults && app.testResults.length > 0) {
        for (const result of app.testResults) {
          // Get test details
          const test = await Test.findById(result.testId);
          
          allResults.push({
            _id: result._id || result.testId,
            testId: test ? test._id : result.testId,
            title: test ? test.title : 'Test',
            type: result.type || 'aptitude',
            earnedMarks: result.score,
            totalMarks: result.maxScore,
            percentage: result.percentage,
            status: result.status || 'submitted',
            submittedAt: result.submittedAt,
            jobTitle: app.jobId?.title,
            companyName: app.jobId?.company?.name
          });
        }
      }
    }

    res.json({
      success: true,
      data: allResults
    });
  } catch (error) {
    console.error('❌ Error fetching candidate test history:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get available tests for candidates (tests for jobs they've applied to)
export const getAvailableTests = async (req, res) => {
  console.log('📋 GET /api/tests/candidate/available - Request received');
  console.log('📋 Headers:', req.headers.authorization);
  console.log('📋 Candidate from middleware:', req.candidate?._id);
  
  try {
    const candidateId = req.candidate._id;
    
    // Get all jobs the candidate has applied to
    const candidateApplications = await Application.find({ 
      candidateId: candidateId 
    }).populate('jobId', '_id title');
    
    const appliedJobIds = candidateApplications
      .filter(app => app.jobId) // Filter out any null jobIds
      .map(app => app.jobId._id);
    
    console.log('📋 Applied job IDs:', appliedJobIds);
    
    if (appliedJobIds.length === 0) {
      console.log('📋 No applied jobs found for candidate');
      return res.json({
        success: true,
        data: []
      });
    }
    
    // 1. Get aptitude tests from Test model
    const availableTests = await Test.find({ 
      jobId: { $in: appliedJobIds },
      startDateTime: { $exists: true }
    })
    .populate('jobId', 'title company')
    .populate({
      path: 'jobId',
      populate: {
        path: 'company',
        select: 'name'
      }
    })
    .sort({ startDateTime: 1 });

    // 2. Get coding tests from CodingTest model
    const availableCodingTests = await CodingTest.find({ 
      jobId: { $in: appliedJobIds },
      startDateTime: { $exists: true }
    })
    .populate('jobId', 'title company')
    .populate({
      path: 'jobId',
      populate: {
        path: 'company',
        select: 'name'
      }
    })
    .sort({ startDateTime: 1 });

    // Add current status to aptitude tests
    const testsWithStatus = availableTests.map(test => {
      const testObj = test.toObject();
      testObj.currentStatus = test.getCurrentStatus();
      testObj.timeUntilStart = test.getTimeUntilStart();
      testObj.timeRemaining = test.getTimeRemaining();
      testObj.isAccessible = test.isAccessible();
      return testObj;
    });

    // Add current status to coding tests
    const codingTestsWithStatus = availableCodingTests.map(test => {
      const testObj = test.toObject();
      testObj.currentStatus = test.getCurrentStatus();
      testObj.timeUntilStart = test.getTimeUntilStart();
      testObj.timeRemaining = test.getTimeRemaining();
      testObj.isAccessible = test.isAccessible();
      testObj.type = 'technical'; // Mark as technical type
      return testObj;
    });

    // Merge both test types
    const allTests = [...testsWithStatus, ...codingTestsWithStatus]
      .sort((a, b) => new Date(a.startDateTime) - new Date(b.startDateTime));

    console.log('📋 Found available tests:', allTests.length);
    console.log('📋 Aptitude tests:', testsWithStatus.length);
    console.log('📋 Coding tests:', codingTestsWithStatus.length);
    console.log('📋 Tests:', allTests.map(t => ({ 
      id: t._id, 
      title: t.title,
      type: t.type || 'aptitude',
      jobTitle: t.jobId?.title,
      companyName: t.jobId?.company?.name 
    })));

    res.json({
      success: true,
      data: allTests
    });
  } catch (error) {
    console.error('❌ Error fetching available tests:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
