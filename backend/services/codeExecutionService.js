import axios from 'axios';

// Judge0 API configuration
const JUDGE0_API_URL = process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_API_KEY = process.env.JUDGE0_API_KEY || process.env.RAPIDAPI_KEY;

// Language ID mappings for Judge0
const LANGUAGE_IDS = {
  'javascript': 63,  // Node.js
  'python': 71,      // Python 3
  'java': 62,        // Java
  'cpp': 54,         // C++ (GCC 9.2.0)
  'c': 50,           // C (GCC 9.2.0)
  'go': 60,          // Go
  'rust': 73,        // Rust
  'typescript': 74   // TypeScript
};

// Memory and time limits
const EXECUTION_LIMITS = {
  'javascript': { timeLimit: 5, memoryLimit: 128000 },
  'python': { timeLimit: 5, memoryLimit: 128000 },
  'java': { timeLimit: 10, memoryLimit: 256000 },
  'cpp': { timeLimit: 5, memoryLimit: 128000 },
  'c': { timeLimit: 5, memoryLimit: 128000 },
  'go': { timeLimit: 5, memoryLimit: 128000 },
  'rust': { timeLimit: 10, memoryLimit: 128000 },
  'typescript': { timeLimit: 5, memoryLimit: 128000 }
};

class CodeExecutionService {
  constructor() {
    this.apiHeaders = {
      'Content-Type': 'application/json',
      'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
      'X-RapidAPI-Key': JUDGE0_API_KEY
    };
  }

  // Execute code against test cases
  async executeCode(language, code, testCases, timeLimit = null) {
    try {
      if (!LANGUAGE_IDS[language]) {
        throw new Error(`Unsupported language: ${language}`);
      }

      const languageId = LANGUAGE_IDS[language];
      const limits = EXECUTION_LIMITS[language];
      const actualTimeLimit = timeLimit || limits.timeLimit;

      const results = [];

      // Execute code for each test case
      for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        
        try {
          const result = await this.executeSingleTestCase(
            languageId,
            code,
            testCase.input,
            testCase.expectedOutput,
            actualTimeLimit,
            limits.memoryLimit
          );

          results.push({
            testCaseIndex: i,
            input: testCase.input,
            expectedOutput: testCase.expectedOutput,
            actualOutput: result.stdout || '',
            passed: this.compareOutputs(result.stdout, testCase.expectedOutput),
            executionTime: result.time ? parseFloat(result.time) * 1000 : 0, // Convert to ms
            memoryUsed: result.memory || 0,
            error: result.stderr || result.compile_output || null,
            status: result.status?.description || 'Unknown'
          });

        } catch (error) {
          results.push({
            testCaseIndex: i,
            input: testCase.input,
            expectedOutput: testCase.expectedOutput,
            actualOutput: '',
            passed: false,
            executionTime: 0,
            memoryUsed: 0,
            error: error.message,
            status: 'Error'
          });
        }

        // Add small delay to avoid rate limiting
        if (i < testCases.length - 1) {
          await this.delay(100);
        }
      }

      return {
        language,
        totalTestCases: testCases.length,
        passedTestCases: results.filter(r => r.passed).length,
        results,
        overallSuccess: results.every(r => r.passed),
        totalExecutionTime: results.reduce((sum, r) => sum + r.executionTime, 0),
        maxMemoryUsed: Math.max(...results.map(r => r.memoryUsed))
      };

    } catch (error) {
      console.error('Code execution error:', error);
      throw new Error(`Execution failed: ${error.message}`);
    }
  }

  // Execute code for a single test case
  async executeSingleTestCase(languageId, code, input, expectedOutput, timeLimit, memoryLimit) {
    try {
      // Submit code for execution
      const submissionResponse = await axios.post(
        `${JUDGE0_API_URL}/submissions`,
        {
          language_id: languageId,
          source_code: Buffer.from(code).toString('base64'),
          stdin: Buffer.from(input).toString('base64'),
          expected_output: Buffer.from(expectedOutput).toString('base64'),
          cpu_time_limit: timeLimit,
          memory_limit: memoryLimit,
          wall_time_limit: timeLimit + 2,
          max_processes_and_or_threads: 60,
          enable_per_process_and_thread_time_limit: false,
          enable_per_process_and_thread_memory_limit: false,
          max_file_size: 1024
        },
        { headers: this.apiHeaders }
      );

      const submissionToken = submissionResponse.data.token;

      // Poll for results
      let attempts = 0;
      const maxAttempts = 30; // 30 seconds max wait time

      while (attempts < maxAttempts) {
        await this.delay(1000); // Wait 1 second

        const resultResponse = await axios.get(
          `${JUDGE0_API_URL}/submissions/${submissionToken}`,
          { headers: this.apiHeaders }
        );

        const result = resultResponse.data;

        // Check if execution is complete
        if (result.status && result.status.id > 2) {
          // Decode base64 outputs
          if (result.stdout) {
            result.stdout = Buffer.from(result.stdout, 'base64').toString('utf-8');
          }
          if (result.stderr) {
            result.stderr = Buffer.from(result.stderr, 'base64').toString('utf-8');
          }
          if (result.compile_output) {
            result.compile_output = Buffer.from(result.compile_output, 'base64').toString('utf-8');
          }

          return result;
        }

        attempts++;
      }

      throw new Error('Execution timeout - results not available');

    } catch (error) {
      if (error.response) {
        console.error('Judge0 API error:', error.response.data);
        throw new Error(`Judge0 API error: ${error.response.data.message || 'Unknown error'}`);
      }
      throw error;
    }
  }

  // Compare expected vs actual output
  compareOutputs(actual, expected) {
    if (!actual && !expected) return true;
    if (!actual || !expected) return false;

    // Normalize whitespace and line endings
    const normalizeOutput = (output) => {
      return output
        .toString()
        .trim()
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .replace(/\s+$/gm, '') // Remove trailing whitespace from each line
        .toLowerCase();
    };

    return normalizeOutput(actual) === normalizeOutput(expected);
  }

  // Simple delay utility
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get supported languages
  getSupportedLanguages() {
    return Object.keys(LANGUAGE_IDS);
  }

  // Validate code before execution
  validateCode(language, code) {
    if (!code || code.trim().length === 0) {
      throw new Error('Code cannot be empty');
    }

    if (!LANGUAGE_IDS[language]) {
      throw new Error(`Unsupported language: ${language}`);
    }

    // Basic security checks
    const dangerousPatterns = [
      /import\s+os/i,
      /import\s+subprocess/i,
      /import\s+sys/i,
      /exec\s*\(/i,
      /eval\s*\(/i,
      /system\s*\(/i,
      /Runtime\.getRuntime/i,
      /ProcessBuilder/i,
      /__import__/i,
      /open\s*\(/i,
      /file\s*\(/i
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(code)) {
        throw new Error('Code contains potentially dangerous operations');
      }
    }

    return true;
  }

  // Calculate score based on test case results
  calculateScore(results, totalPoints = 100) {
    if (!results || results.length === 0) return 0;

    const passedCount = results.filter(r => r.passed).length;
    const totalCount = results.length;
    
    return Math.round((passedCount / totalCount) * totalPoints);
  }

  // Get execution statistics
  getExecutionStats(results) {
    if (!results || results.length === 0) {
      return {
        totalTests: 0,
        passed: 0,
        failed: 0,
        successRate: 0,
        averageTime: 0,
        totalTime: 0,
        maxMemory: 0
      };
    }

    const passed = results.filter(r => r.passed).length;
    const failed = results.length - passed;
    const totalTime = results.reduce((sum, r) => sum + (r.executionTime || 0), 0);
    const maxMemory = Math.max(...results.map(r => r.memoryUsed || 0));

    return {
      totalTests: results.length,
      passed,
      failed,
      successRate: Math.round((passed / results.length) * 100),
      averageTime: Math.round(totalTime / results.length),
      totalTime: Math.round(totalTime),
      maxMemory
    };
  }
}

// Export singleton instance
export default new CodeExecutionService();
