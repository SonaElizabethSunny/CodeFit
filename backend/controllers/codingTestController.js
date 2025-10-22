import CodingTest from '../models/CodingTest.js';
import CodingSubmission from '../models/CodingSubmission.js';
import judge0Service from '../services/judge0Service.js';
import localCodeExecutor from '../services/localCodeExecutor.js';

// Create a new coding test (Recruiter)
export const createCodingTest = async (req, res) => {
  console.log('🧪 Creating coding test...');
  console.log('📋 Request body:', JSON.stringify(req.body, null, 2));
  console.log('👤 Recruiter ID:', req.recruiter?._id);
  
  try {
    const {
      title,
      description,
      duration,
      startDateTime,
      endDateTime,
      questions,
      allowedLanguages,
      maxAttempts,
      showResults,
      fullScreenRequired,
      tabSwitchLimit,
      copyPasteDisabled,
      jobId
    } = req.body;

    console.log('✅ Extracted fields:', {
      title,
      description,
      duration,
      startDateTime,
      endDateTime,
      questionCount: questions?.length,
      jobId
    });

    // Validate required fields
    if (!title || !description || !duration || !startDateTime || !questions || questions.length === 0) {
      console.log('❌ Validation failed - missing required fields');
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: title, description, duration, startDateTime, questions'
      });
    }

    // Validate start time is in future
    const startDate = new Date(startDateTime);
    const now = new Date();
    
    console.log('🕒 Start date validation:', {
      startDate: startDate.toISOString(),
      now: now.toISOString(),
      isInFuture: startDate > now
    });
    
    if (startDate <= now) {
      console.log('❌ Start time validation failed - must be in future');
      return res.status(400).json({
        success: false,
        message: 'Start time must be in the future'
      });
    }

    // Validate questions
    console.log('🔍 Validating questions...');
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      console.log(`Question ${i + 1}:`, {
        title: question.title,
        hasDescription: !!question.description,
        testCaseCount: question.testCases?.length
      });
      
      if (!question.title || !question.description || !question.testCases || question.testCases.length === 0) {
        console.log(`❌ Question ${i + 1} validation failed`);
        return res.status(400).json({
          success: false,
          message: `Question ${i + 1} is missing required fields: title, description, testCases`
        });
      }
    }

    const testData = {
      title,
      description,
      duration,
      startDateTime: startDate,
      endDateTime: endDateTime ? new Date(endDateTime) : null,
      questions,
      allowedLanguages: allowedLanguages || ['python', 'javascript', 'java', 'cpp'],
      maxAttempts: maxAttempts || 1,
      showResults: showResults || false,
      fullScreenRequired: fullScreenRequired !== false,
      tabSwitchLimit: tabSwitchLimit || 3,
      copyPasteDisabled: copyPasteDisabled !== false,
      createdBy: req.recruiter._id,
      jobId: jobId || null
    };

    console.log('💾 Creating coding test in database with data:', JSON.stringify(testData, null, 2));
    
    const codingTest = await CodingTest.create(testData);

    console.log('✅ Coding test created successfully:', codingTest._id);
    
    res.status(201).json({
      success: true,
      data: codingTest,
      message: 'Coding test created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating coding test:', error);
    console.error('❌ Error stack:', error.stack);
    console.error('❌ Error name:', error.name);
    console.error('❌ Error details:', JSON.stringify(error, null, 2));
    
    res.status(500).json({
      success: false,
      message: 'Failed to create coding test',
      error: error.message
    });
  }
};

// Get all coding tests for recruiter
export const getRecruiterCodingTests = async (req, res) => {
  try {
    const tests = await CodingTest.find({ createdBy: req.recruiter._id })
      .populate('jobId', 'title')
      .sort({ createdAt: -1 });

    // Update status for each test
    const testsWithStatus = tests.map(test => {
      const testObj = test.toObject();
      testObj.currentStatus = test.getCurrentStatus();
      testObj.timeUntilStart = test.getTimeUntilStart();
      testObj.timeRemaining = test.getTimeRemaining();
      testObj.isAccessible = test.isAccessible();
      return testObj;
    });

    res.json({
      success: true,
      data: testsWithStatus
    });

  } catch (error) {
    console.error('❌ Error fetching recruiter coding tests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch coding tests',
      error: error.message
    });
  }
};

// Get available coding tests for candidates
export const getAvailableCodingTests = async (req, res) => {
  try {
    // Get all public coding tests that are scheduled
    const tests = await CodingTest.find({
      startDateTime: { $exists: true }
    }).sort({ startDateTime: 1 });

    // Add current status to each test
    const testsWithStatus = tests.map(test => {
      const testObj = test.toObject();
      testObj.currentStatus = test.getCurrentStatus();
      testObj.timeUntilStart = test.getTimeUntilStart();
      testObj.timeRemaining = test.getTimeRemaining();
      testObj.isAccessible = test.isAccessible();
      
      // Hide sensitive information for candidates
      delete testObj.questions;
      
      return testObj;
    });

    res.json({
      success: true,
      data: testsWithStatus
    });

  } catch (error) {
    console.error('❌ Error fetching available coding tests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available coding tests',
      error: error.message
    });
  }
};

// Get coding test by ID (with access control)
export const getCodingTestById = async (req, res) => {
  try {
    const { testId } = req.params;
    const test = await CodingTest.findById(testId);

    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Coding test not found'
      });
    }

    const currentStatus = test.getCurrentStatus();
    const isAccessible = test.isAccessible();

    // For candidates - implement access control
    if (req.candidate) {
      if (currentStatus === 'upcoming') {
        // Before test starts - show basic info only
        return res.json({
          success: true,
          data: {
            _id: test._id,
            title: test.title,
            description: test.description,
            duration: test.duration,
            startDateTime: test.startDateTime,
            endDateTime: test.endDateTime,
            totalMarks: test.totalMarks,
            questionCount: test.questions.length,
            allowedLanguages: test.allowedLanguages,
            currentStatus,
            timeUntilStart: test.getTimeUntilStart(),
            isAccessible: false
          }
        });
      } else if (currentStatus === 'live') {
        // During test - show full test without answers
        const testForCandidate = {
          ...test.toObject(),
          questions: test.questions.map(q => ({
            _id: q._id,
            title: q.title,
            description: q.description,
            difficulty: q.difficulty,
            languagesAllowed: q.languagesAllowed,
            sampleInput: q.sampleInput,
            sampleOutput: q.sampleOutput,
            marks: q.marks,
            timeLimit: q.timeLimit,
            memoryLimit: q.memoryLimit,
            // Hide test cases from candidates
            testCases: q.testCases.filter(tc => !tc.isHidden)
          })),
          currentStatus,
          timeRemaining: test.getTimeRemaining(),
          isAccessible: true
        };

        return res.json({
          success: true,
          data: testForCandidate
        });
      } else {
        // After test ends
        return res.json({
          success: false,
          message: 'Test has ended and is no longer accessible',
          data: {
            currentStatus,
            message: 'This test has been completed'
          }
        });
      }
    }

    // For recruiters - show everything
    if (req.recruiter) {
      const testObj = test.toObject();
      testObj.currentStatus = currentStatus;
      testObj.timeUntilStart = test.getTimeUntilStart();
      testObj.timeRemaining = test.getTimeRemaining();
      testObj.isAccessible = isAccessible;

      return res.json({
        success: true,
        data: testObj
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Unauthorized access'
    });

  } catch (error) {
    console.error('❌ Error fetching coding test:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch coding test',
      error: error.message
    });
  }
};

// Run code (for testing during development)
export const runCode = async (req, res) => {
  try {
    const { code, language, input } = req.body;

    if (!code || !language) {
      return res.status(400).json({
        success: false,
        message: 'Code and language are required'
      });
    }

    console.log(`🚀 Running ${language} code using local executor...`);
    
    // Use local code executor instead of Judge0
    const result = await localCodeExecutor.executeCode(code, language, input || '');

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('❌ Error running code:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to execute code',
      error: error.message
    });
  }
};

// Submit coding test solution
export const submitCodingTest = async (req, res) => {
  console.log('🚀 ==============================================');
  console.log('🚀 CODING TEST SUBMISSION RECEIVED');
  console.log('🚀 ==============================================');
  
  try {
    const { testId } = req.params;
    const { questionSubmissions } = req.body;
    const candidateId = req.candidate._id;

    console.log(`📝 Test ID: ${testId}`);
    console.log(`👤 Candidate ID: ${candidateId}`);
    console.log(`📋 Question Submissions:`, JSON.stringify(questionSubmissions, null, 2));

    // Validate test exists and is accessible
    const test = await CodingTest.findById(testId);
    console.log(`🔍 Test found: ${!!test}`);
    
    if (!test) {
      console.log('❌ Test not found in database!');
      return res.status(404).json({
        success: false,
        message: 'Test not found'
      });
    }
    
    console.log(`📊 Test details: ${test.title}, JobId: ${test.jobId || 'NO JOB LINKED'}`);
    console.log(`⏰ Test accessible: ${test.isAccessible()}, Status: ${test.getCurrentStatus()}`);

    if (!test.isAccessible()) {
      return res.status(403).json({
        success: false,
        message: 'Test is not currently accessible'
      });
    }

    // Check if candidate already submitted
    const existingSubmission = await CodingSubmission.findOne({
      candidateId,
      testId
    });

    if (existingSubmission && existingSubmission.status === 'submitted') {
      return res.status(400).json({
        success: false,
        message: 'Test already submitted'
      });
    }

    console.log(`🧪 Evaluating submission for test ${testId}...`);

    // Process each question submission
    const processedSubmissions = [];
    let totalEarnedMarks = 0;

    for (const submission of questionSubmissions) {
      const question = test.questions.id(submission.questionId);
      if (!question) {
        continue;
      }

      console.log(`📝 Evaluating question: ${question.title}`);
      
      // Check if test cases exist
      if (!question.testCases || question.testCases.length === 0) {
        console.log(`⚠️ Warning: Question has no test cases! Skipping evaluation.`);
        continue;
      }
      
      console.log(`📝 Question has ${question.testCases.length} test cases`);
      
      // Log test case details for debugging
      question.testCases.forEach((tc, idx) => {
        console.log(`  Test Case ${idx + 1}:`);
        console.log(`    Input: "${tc.input || '(no input)'}"`);
        console.log(`    Expected Output: "${tc.expectedOutput}"`);
      });

      // Run code against test cases using local executor
      const testResult = await localCodeExecutor.runTestCases(
        submission.code,
        submission.language,
        question.testCases,
        question.timeLimit
      );

      console.log(`📊 Test Results:`, {
        total: testResult.summary.totalTestCases,
        passed: testResult.summary.passedTestCases,
        failed: testResult.summary.failedTestCases,
        successRate: testResult.summary.successRate
      });

      // Calculate marks based on passed test cases
      const earnedMarks = Math.round(
        (testResult.summary.passedTestCases / testResult.summary.totalTestCases) * question.marks
      );

      console.log(`💯 Marks: ${earnedMarks}/${question.marks}`);

      totalEarnedMarks += earnedMarks;

      processedSubmissions.push({
        questionId: submission.questionId,
        code: submission.code,
        language: submission.language,
        testCaseResults: testResult.results,
        totalTestCases: testResult.summary.totalTestCases,
        passedTestCases: testResult.summary.passedTestCases,
        maxMarks: question.marks,
        earnedMarks: earnedMarks,
        submittedAt: new Date(),
        executionTime: testResult.summary.totalExecutionTime
      });
    }

    // Create or update submission
    const submissionData = {
      candidateId,
      testId,
      questionSubmissions: processedSubmissions,
      totalMarks: test.totalMarks,
      earnedMarks: totalEarnedMarks,
      percentage: Math.round((totalEarnedMarks / test.totalMarks) * 100),
      startedAt: existingSubmission?.startedAt || new Date(),
      submittedAt: new Date(),
      status: 'submitted'
    };

    let submission;
    if (existingSubmission) {
      submission = await CodingSubmission.findByIdAndUpdate(
        existingSubmission._id,
        submissionData,
        { new: true }
      );
    } else {
      submission = await CodingSubmission.create(submissionData);
    }

    console.log(`✅ Submission evaluated: ${submission.percentage}% (${totalEarnedMarks}/${test.totalMarks})`);

    res.json({
      success: true,
      data: {
        submissionId: submission._id,
        totalMarks: test.totalMarks,
        earnedMarks: totalEarnedMarks,
        percentage: submission.percentage,
        questionResults: processedSubmissions.map(sub => ({
          questionId: sub.questionId,
          passedTestCases: sub.passedTestCases,
          totalTestCases: sub.totalTestCases,
          earnedMarks: sub.earnedMarks,
          maxMarks: sub.maxMarks
        }))
      },
      message: 'Test submitted and evaluated successfully'
    });

  } catch (error) {
    console.error('❌ Error submitting coding test:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit test',
      error: error.message
    });
  }
};

// Get test results for recruiter
export const getCodingTestResults = async (req, res) => {
  try {
    const { testId } = req.params;

    // Verify test belongs to recruiter
    const test = await CodingTest.findOne({
      _id: testId,
      createdBy: req.recruiter._id
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Test not found or unauthorized'
      });
    }

    // Get all submissions for this test
    const submissions = await CodingSubmission.find({ testId })
      .populate('candidateId', 'name email')
      .sort({ percentage: -1, submittedAt: 1 });

    // Add ranking
    submissions.forEach((submission, index) => {
      submission.rank = index + 1;
    });

    // Calculate statistics
    const stats = {
      totalParticipants: submissions.length,
      averageScore: submissions.length > 0 
        ? Math.round(submissions.reduce((sum, sub) => sum + sub.percentage, 0) / submissions.length)
        : 0,
      highestScore: submissions.length > 0 ? submissions[0].percentage : 0,
      lowestScore: submissions.length > 0 ? submissions[submissions.length - 1].percentage : 0,
      completionRate: Math.round((submissions.filter(sub => sub.status === 'submitted').length / submissions.length) * 100) || 0
    };

    res.json({
      success: true,
      data: {
        test: {
          _id: test._id,
          title: test.title,
          totalMarks: test.totalMarks,
          questionCount: test.questions.length
        },
        submissions,
        statistics: stats
      }
    });

  } catch (error) {
    console.error('❌ Error fetching test results:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test results',
      error: error.message
    });
  }
};

// Delete coding test
export const deleteCodingTest = async (req, res) => {
  try {
    const { testId } = req.params;

    const test = await CodingTest.findOneAndDelete({
      _id: testId,
      createdBy: req.recruiter._id
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Test not found or unauthorized'
      });
    }

    // Also delete related submissions
    await CodingSubmission.deleteMany({ testId });

    res.json({
      success: true,
      message: 'Coding test deleted successfully'
    });

  } catch (error) {
    console.error('❌ Error deleting coding test:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete test',
      error: error.message
    });
  }
};
