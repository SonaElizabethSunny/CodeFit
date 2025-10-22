import TestSession from "../models/TestSession.js";
import Test from "../models/Test.js";
import codeExecutionService from "../services/codeExecutionService.js";

/**
 * Run code against sample test cases during test (before submission)
 * This allows candidates to test their code like HackerRank
 */
export const runCode = async (req, res) => {
  try {
    const { sessionToken, questionId, code, language } = req.body;
    const candidateId = req.candidate._id;

    // Validate input
    if (!sessionToken || !questionId || !code || !language) {
      return res.status(400).json({ 
        message: "Missing required fields: sessionToken, questionId, code, language" 
      });
    }

    // Validate session
    const session = await TestSession.findOne({
      sessionToken,
      candidateId,
      status: 'active'
    }).populate('testId');

    if (!session) {
      return res.status(401).json({ message: "Invalid or expired test session" });
    }

    // Find the question
    const test = session.testId;
    const question = test.questions.find(q => q._id.toString() === questionId);

    if (!question) {
      return res.status(404).json({ message: "Question not found in this test" });
    }

    if (question.type !== 'coding') {
      return res.status(400).json({ message: "This endpoint is only for coding questions" });
    }

    // Validate code
    try {
      codeExecutionService.validateCode(language, code);
    } catch (validationError) {
      return res.status(400).json({ 
        message: "Code validation failed",
        error: validationError.message 
      });
    }

    // Get sample test cases (not hidden ones)
    const sampleTestCases = question.testCases.filter(tc => !tc.isHidden);
    
    if (sampleTestCases.length === 0) {
      return res.status(400).json({ 
        message: "No sample test cases available for this question" 
      });
    }

    // Execute code against sample test cases
    const startTime = Date.now();
    const executionResult = await codeExecutionService.executeCode(
      language,
      code,
      sampleTestCases
    );
    const executionTime = Date.now() - startTime;

    // Track this code run in session activities
    session.activities.push({
      type: 'code_run',
      timestamp: new Date(),
      data: {
        questionId,
        language,
        passed: executionResult.passedTestCases,
        total: executionResult.totalTestCases,
        executionTime
      }
    });

    await session.save();

    // Format response similar to HackerRank
    const testResults = executionResult.results.map((result, index) => ({
      testCaseNumber: index + 1,
      status: result.passed ? 'Passed' : 'Failed',
      input: result.input,
      expectedOutput: result.expectedOutput,
      actualOutput: result.actualOutput || '',
      passed: result.passed,
      executionTime: `${result.executionTime.toFixed(2)}ms`,
      memoryUsed: `${(result.memoryUsed / 1024).toFixed(2)}KB`,
      error: result.error || null
    }));

    // Calculate statistics
    const stats = codeExecutionService.getExecutionStats(executionResult.results);

    res.json({
      success: true,
      message: "Code executed successfully",
      results: {
        testCases: testResults,
        summary: {
          totalTestCases: stats.totalTests,
          passedTestCases: stats.passed,
          failedTestCases: stats.failed,
          successRate: stats.successRate,
          totalExecutionTime: `${stats.totalTime.toFixed(2)}ms`,
          averageExecutionTime: `${stats.averageTime.toFixed(2)}ms`,
          maxMemoryUsed: `${(stats.maxMemory / 1024).toFixed(2)}KB`
        },
        verdict: executionResult.overallSuccess ? 'All test cases passed! ✓' : 'Some test cases failed',
        status: executionResult.overallSuccess ? 'success' : 'partial',
        language,
        compilationOutput: executionResult.compilationOutput || null
      }
    });

  } catch (error) {
    console.error('Code run error:', error);
    
    // Handle specific execution errors
    if (error.message.includes('timeout')) {
      return res.status(408).json({ 
        success: false,
        message: "Code execution timeout",
        error: "Your code took too long to execute. Please optimize your solution."
      });
    }

    if (error.message.includes('memory')) {
      return res.status(400).json({ 
        success: false,
        message: "Memory limit exceeded",
        error: "Your code used too much memory. Please optimize your solution."
      });
    }

    res.status(500).json({ 
      success: false,
      message: "Code execution failed",
      error: error.message 
    });
  }
};

/**
 * Submit code for final evaluation (runs all test cases including hidden ones)
 */
export const submitCode = async (req, res) => {
  try {
    const { sessionToken, questionId, code, language } = req.body;
    const candidateId = req.candidate._id;

    // Validate input
    if (!sessionToken || !questionId || !code || !language) {
      return res.status(400).json({ 
        message: "Missing required fields" 
      });
    }

    // Validate session
    const session = await TestSession.findOne({
      sessionToken,
      candidateId,
      status: 'active'
    }).populate('testId');

    if (!session) {
      return res.status(401).json({ message: "Invalid or expired test session" });
    }

    // Find the question
    const test = session.testId;
    const question = test.questions.find(q => q._id.toString() === questionId);

    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    // Validate code
    try {
      codeExecutionService.validateCode(language, code);
    } catch (validationError) {
      return res.status(400).json({ 
        message: "Code validation failed",
        error: validationError.message 
      });
    }

    // Execute against ALL test cases (including hidden ones)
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
      const weight = testCase?.weight || 1;
      totalWeight += weight;
      
      if (result.passed) {
        earnedWeight += weight;
      }
    });

    const score = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * question.points) : 0;
    const percentage = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

    // Separate sample and hidden test results
    const sampleResults = executionResult.results
      .filter((_, index) => !allTestCases[index]?.isHidden)
      .map((result, index) => ({
        testCaseNumber: index + 1,
        status: result.passed ? 'Passed' : 'Failed',
        input: result.input,
        expectedOutput: result.expectedOutput,
        actualOutput: result.actualOutput || '',
        passed: result.passed,
        executionTime: `${result.executionTime.toFixed(2)}ms`,
        memoryUsed: `${(result.memoryUsed / 1024).toFixed(2)}KB`
      }));

    const hiddenResults = executionResult.results
      .filter((_, index) => allTestCases[index]?.isHidden);

    const hiddenPassed = hiddenResults.filter(r => r.passed).length;
    const hiddenTotal = hiddenResults.length;

    // Track submission in session
    session.activities.push({
      type: 'code_submission',
      timestamp: new Date(),
      data: {
        questionId,
        language,
        score,
        percentage,
        totalPassed: executionResult.passedTestCases,
        totalTests: executionResult.totalTestCases
      }
    });

    // Update or add to final answers
    const answerMap = new Map(session.finalAnswers);
    answerMap.set(questionId, {
      code,
      language,
      submittedAt: new Date(),
      score,
      percentage,
      executionResult: {
        totalTestCases: executionResult.totalTestCases,
        passedTestCases: executionResult.passedTestCases,
        samplePassed: sampleResults.filter(r => r.passed).length,
        sampleTotal: sampleResults.length,
        hiddenPassed,
        hiddenTotal
      }
    });
    session.finalAnswers = answerMap;

    await session.save();

    // Format response
    res.json({
      success: true,
      message: "Code submitted successfully",
      results: {
        score,
        maxScore: question.points,
        percentage,
        verdict: executionResult.overallSuccess 
          ? 'All test cases passed! 🎉' 
          : `${executionResult.passedTestCases}/${executionResult.totalTestCases} test cases passed`,
        sampleTestCases: {
          results: sampleResults,
          passed: sampleResults.filter(r => r.passed).length,
          total: sampleResults.length
        },
        hiddenTestCases: {
          passed: hiddenPassed,
          total: hiddenTotal,
          message: hiddenTotal > 0 
            ? `${hiddenPassed}/${hiddenTotal} hidden test cases passed` 
            : 'No hidden test cases'
        },
        summary: {
          totalTestCases: executionResult.totalTestCases,
          passedTestCases: executionResult.passedTestCases,
          failedTestCases: executionResult.totalTestCases - executionResult.passedTestCases,
          successRate: Math.round((executionResult.passedTestCases / executionResult.totalTestCases) * 100),
          totalExecutionTime: `${executionResult.totalExecutionTime.toFixed(2)}ms`,
          maxMemoryUsed: `${(executionResult.maxMemoryUsed / 1024).toFixed(2)}KB`
        },
        status: executionResult.overallSuccess ? 'accepted' : 'wrong_answer'
      }
    });

  } catch (error) {
    console.error('Code submission error:', error);
    res.status(500).json({ 
      success: false,
      message: "Code submission failed",
      error: error.message 
    });
  }
};

/**
 * Get custom input execution (for testing with custom input)
 */
export const runCustomInput = async (req, res) => {
  try {
    const { sessionToken, questionId, code, language, customInput } = req.body;
    const candidateId = req.candidate._id;

    if (!sessionToken || !questionId || !code || !language || customInput === undefined) {
      return res.status(400).json({ 
        message: "Missing required fields" 
      });
    }

    // Validate session
    const session = await TestSession.findOne({
      sessionToken,
      candidateId,
      status: 'active'
    }).populate('testId');

    if (!session) {
      return res.status(401).json({ message: "Invalid or expired test session" });
    }

    // Validate code
    try {
      codeExecutionService.validateCode(language, code);
    } catch (validationError) {
      return res.status(400).json({ 
        message: "Code validation failed",
        error: validationError.message 
      });
    }

    // Create a single test case with custom input (no expected output)
    const customTestCase = [{
      input: customInput,
      expectedOutput: '', // No expected output for custom input
      isHidden: false,
      weight: 1
    }];

    const executionResult = await codeExecutionService.executeCode(
      language,
      code,
      customTestCase
    );

    const result = executionResult.results[0];

    res.json({
      success: true,
      message: "Custom input executed successfully",
      result: {
        input: customInput,
        output: result.actualOutput || '',
        executionTime: `${result.executionTime.toFixed(2)}ms`,
        memoryUsed: `${(result.memoryUsed / 1024).toFixed(2)}KB`,
        error: result.error || null,
        status: result.error ? 'Error' : 'Success'
      }
    });

  } catch (error) {
    console.error('Custom input execution error:', error);
    res.status(500).json({ 
      success: false,
      message: "Execution failed",
      error: error.message 
    });
  }
};
