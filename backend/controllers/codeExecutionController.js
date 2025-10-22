import codeExecutionService from '../services/codeExecutionService.js';
import TestSession from '../models/TestSession.js';
import Test from '../models/Test.js';
import rateLimit from 'express-rate-limit';

// Rate limiting for code execution
export const codeExecutionLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10, // 10 requests per minute per IP
  message: {
    error: 'Too many code execution requests. Please wait before trying again.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Execute code endpoint
export const executeCode = async (req, res) => {
  try {
    const {
      language,
      code,
      testCases,
      sessionToken,
      questionId
    } = req.body;

    // Validate required fields
    if (!language || !code || !testCases) {
      return res.status(400).json({
        error: 'Missing required fields: language, code, testCases'
      });
    }

    // Validate session if provided
    let session = null;
    if (sessionToken) {
      session = await TestSession.findOne({
        sessionToken,
        status: 'active',
        expiresAt: { $gt: new Date() }
      });

      if (!session) {
        return res.status(401).json({
          error: 'Invalid or expired session'
        });
      }

      // Log activity
      session.activities.push({
        type: 'code_run',
        questionId,
        timestamp: new Date(),
        data: {
          language,
          codeLength: code.length,
          testCasesCount: testCases.length
        }
      });
      await session.save();
    }

    // Validate code
    try {
      codeExecutionService.validateCode(language, code);
    } catch (validationError) {
      return res.status(400).json({
        error: validationError.message
      });
    }

    // Execute code
    const executionResult = await codeExecutionService.executeCode(
      language,
      code,
      testCases
    );

    // Calculate score and stats
    const score = codeExecutionService.calculateScore(executionResult.results);
    const stats = codeExecutionService.getExecutionStats(executionResult.results);

    // Update session with draft answer if session exists
    if (session && questionId) {
      if (!session.draftAnswers) {
        session.draftAnswers = new Map();
      }
      
      session.draftAnswers.set(questionId, {
        language,
        code,
        lastExecutionResult: {
          score,
          stats,
          timestamp: new Date()
        }
      });
      
      await session.save();
    }

    res.json({
      success: true,
      language,
      executionResult,
      score,
      stats,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Code execution error:', error);
    
    // Log error activity if session exists
    if (req.body.sessionToken) {
      try {
        const session = await TestSession.findOne({
          sessionToken: req.body.sessionToken
        });
        
        if (session) {
          session.activities.push({
            type: 'code_run',
            questionId: req.body.questionId,
            timestamp: new Date(),
            data: {
              error: error.message,
              language: req.body.language
            }
          });
          await session.save();
        }
      } catch (logError) {
        console.error('Error logging activity:', logError);
      }
    }

    res.status(500).json({
      success: false,
      error: 'Code execution failed',
      message: error.message
    });
  }
};

// Get supported languages
export const getSupportedLanguages = async (req, res) => {
  try {
    const languages = codeExecutionService.getSupportedLanguages();
    
    res.json({
      success: true,
      languages: languages.map(lang => ({
        id: lang,
        name: lang.charAt(0).toUpperCase() + lang.slice(1),
        fileExtension: getFileExtension(lang)
      }))
    });
  } catch (error) {
    console.error('Get languages error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get supported languages'
    });
  }
};

// Test code execution service health
export const healthCheck = async (req, res) => {
  try {
    // Simple test execution
    const testResult = await codeExecutionService.executeCode(
      'javascript',
      'console.log("Hello, World!");',
      [{
        input: '',
        expectedOutput: 'Hello, World!'
      }]
    );

    res.json({
      success: true,
      message: 'Code execution service is healthy',
      testResult: {
        passed: testResult.overallSuccess,
        executionTime: testResult.totalExecutionTime
      }
    });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      success: false,
      error: 'Code execution service is unhealthy',
      message: error.message
    });
  }
};

// Submit final code for a question
export const submitCode = async (req, res) => {
  try {
    const {
      sessionToken,
      questionId,
      language,
      code
    } = req.body;

    // Validate session
    const session = await TestSession.findOne({
      sessionToken,
      status: 'active',
      expiresAt: { $gt: new Date() }
    }).populate('testId');

    if (!session) {
      return res.status(401).json({
        error: 'Invalid or expired session'
      });
    }

    // Get test and question details
    const test = session.testId;
    const question = test.questions.id(questionId);

    if (!question) {
      return res.status(404).json({
        error: 'Question not found'
      });
    }

    // Validate language is allowed
    if (question.allowedLanguages && !question.allowedLanguages.includes(language)) {
      return res.status(400).json({
        error: `Language ${language} is not allowed for this question`
      });
    }

    // Execute against all test cases (including hidden ones)
    const allTestCases = question.testCases || [];
    const executionResult = await codeExecutionService.executeCode(
      language,
      code,
      allTestCases
    );

    // Calculate weighted score
    let totalWeight = 0;
    let earnedWeight = 0;

    executionResult.results.forEach((result, index) => {
      const testCase = allTestCases[index];
      const weight = testCase.weight || 1;
      totalWeight += weight;
      
      if (result.passed) {
        earnedWeight += weight;
      }
    });

    const score = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * question.points) : 0;

    // Store final answer
    if (!session.finalAnswers) {
      session.finalAnswers = new Map();
    }

    session.finalAnswers.set(questionId, {
      language,
      code,
      submittedAt: new Date(),
      executionResult,
      score,
      maxPoints: question.points
    });

    // Log submission activity
    session.activities.push({
      type: 'code_submitted',
      questionId,
      timestamp: new Date(),
      data: {
        language,
        score,
        maxPoints: question.points,
        testCasesPassed: executionResult.passedTestCases,
        totalTestCases: executionResult.totalTestCases
      }
    });

    await session.save();

    res.json({
      success: true,
      message: 'Code submitted successfully',
      result: {
        score,
        maxPoints: question.points,
        percentage: Math.round((score / question.points) * 100),
        testCasesPassed: executionResult.passedTestCases,
        totalTestCases: executionResult.totalTestCases,
        executionStats: codeExecutionService.getExecutionStats(executionResult.results)
      }
    });

  } catch (error) {
    console.error('Submit code error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit code',
      message: error.message
    });
  }
};

// Helper function to get file extension for language
function getFileExtension(language) {
  const extensions = {
    'javascript': '.js',
    'python': '.py',
    'java': '.java',
    'cpp': '.cpp',
    'c': '.c',
    'go': '.go',
    'rust': '.rs',
    'typescript': '.ts'
  };
  
  return extensions[language] || '.txt';
}

export { codeExecutionService };
