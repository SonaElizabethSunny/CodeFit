import SimpleCodeExecutor from '../services/simpleCodeExecutor.js';
import TestSubmission from '../models/TestSubmission.js';
import ManualTest from '../models/ManualTest.js';

const codeExecutor = new SimpleCodeExecutor();

// Execute code for testing (run button)
export const runCode = async (req, res) => {
  try {
    const {
      code,
      language,
      input = '',
      submissionId,
      questionId
    } = req.body;

    if (!code || !language) {
      return res.status(400).json({
        success: false,
        message: "Code and language are required"
      });
    }

    // Execute the code
    const result = await codeExecutor.executeCode(code, language, input);

    // If submissionId is provided, save as draft
    if (submissionId && questionId) {
      try {
        const submission = await TestSubmission.findById(submissionId);
        if (submission && submission.candidateId.toString() === req.user.id.toString()) {
          // Update auto-save data
          const existingCodeSubmission = submission.autoSaveData.codeSubmissions.find(
            cs => cs.questionId.toString() === questionId.toString()
          );

          if (existingCodeSubmission) {
            existingCodeSubmission.code = code;
            existingCodeSubmission.language = language;
            existingCodeSubmission.lastSaved = new Date();
          } else {
            submission.autoSaveData.codeSubmissions.push({
              questionId,
              language,
              code,
              lastSaved: new Date()
            });
          }

          submission.autoSaveData.lastAutoSave = new Date();
          await submission.save();
        }
      } catch (saveError) {
        console.warn('Failed to auto-save code:', saveError);
      }
    }

    res.json({
      success: true,
      result: {
        output: result.output,
        error: result.error,
        executionTime: result.executionTime,
        success: result.success
      }
    });

  } catch (error) {
    console.error('Run code error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to execute code",
      error: error.message
    });
  }
};

// Submit code for evaluation
export const submitCode = async (req, res) => {
  try {
    const {
      submissionId,
      questionId,
      code,
      language
    } = req.body;

    const candidateId = req.user.id;

    if (!submissionId || !questionId || !code || !language) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    // Get submission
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

    // Get test and question details
    const test = await ManualTest.findById(submission.testId);
    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found"
      });
    }

    const question = test.codingQuestions.id(questionId);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Coding question not found"
      });
    }

    // Validate language is allowed
    if (!question.allowedLanguages.includes(language)) {
      return res.status(400).json({
        success: false,
        message: `Language ${language} is not allowed for this question`
      });
    }

    // Run test cases
    const testResults = await codeExecutor.runTestCases(code, language, question.testCases || []);
    const score = codeExecutor.calculateScore(testResults);
    const pointsObtained = Math.round((score / 100) * question.points);

    // Create code submission record
    const codeSubmission = {
      questionId,
      language,
      code,
      testResults,
      totalTestCases: testResults.length,
      passedTestCases: testResults.filter(r => r.passed).length,
      score,
      pointsObtained,
      executionStatus: testResults.every(r => !r.error) ? 'success' : 'runtime_error',
      timeTaken: 0 // Will be calculated from start time
    };

    // Update or add code submission
    const existingIndex = submission.codeSubmissions.findIndex(
      cs => cs.questionId.toString() === questionId.toString()
    );

    if (existingIndex >= 0) {
      submission.codeSubmissions[existingIndex] = codeSubmission;
    } else {
      submission.codeSubmissions.push(codeSubmission);
    }

    await submission.save();

    res.json({
      success: true,
      message: "Code submitted successfully",
      result: {
        score,
        pointsObtained,
        maxPoints: question.points,
        testCasesPassed: codeSubmission.passedTestCases,
        totalTestCases: codeSubmission.totalTestCases,
        testResults: testResults.map(r => ({
          passed: r.passed,
          input: r.input,
          expectedOutput: r.expectedOutput,
          actualOutput: r.actualOutput,
          error: r.error
        }))
      }
    });

  } catch (error) {
    console.error('Submit code error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to submit code",
      error: error.message
    });
  }
};

// Get supported languages
export const getSupportedLanguages = (req, res) => {
  const languages = [
    { id: 'javascript', name: 'JavaScript', extension: '.js' },
    { id: 'python', name: 'Python', extension: '.py' },
    { id: 'java', name: 'Java', extension: '.java' }
  ];

  res.json({
    success: true,
    languages
  });
};

// Test code execution health
export const healthCheck = async (req, res) => {
  try {
    const testResult = await codeExecutor.executeCode(
      'console.log("Hello, World!");',
      'javascript',
      ''
    );

    res.json({
      success: true,
      message: "Code execution service is healthy",
      testResult: {
        success: testResult.success,
        output: testResult.output
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Code execution service is unhealthy",
      error: error.message
    });
  }
};
