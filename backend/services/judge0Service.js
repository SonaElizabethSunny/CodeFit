import axios from 'axios';

// Judge0 API Configuration
const JUDGE0_API_URL = process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_API_KEY = process.env.JUDGE0_API_KEY || 'your-rapidapi-key';

// Language ID mapping for Judge0
export const LANGUAGE_IDS = {
  'javascript': 63, // Node.js
  'python': 71,     // Python 3
  'java': 62,       // Java
  'cpp': 54,        // C++ (GCC 9.2.0)
  'c': 50,          // C (GCC 9.2.0)
  'csharp': 51,     // C# (Mono 6.6.0.161)
  'go': 60,         // Go (1.13.5)
  'rust': 73,       // Rust (1.40.0)
  'php': 68,        // PHP (7.4.1)
  'ruby': 72,       // Ruby (2.7.0)
  'kotlin': 78,     // Kotlin (1.3.70)
  'swift': 83,      // Swift (5.2.3)
  'typescript': 74  // TypeScript (3.7.4)
};

// Default code templates
export const CODE_TEMPLATES = {
  python: `# Write your solution here
def solve():
    # Your code here
    pass

# Example usage
if __name__ == "__main__":
    solve()`,
  
  javascript: `// Write your solution here
function solve() {
    // Your code here
}

// Example usage
solve();`,
  
  java: `import java.util.*;
import java.io.*;

public class Solution {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        // Your code here
        scanner.close();
    }
}`,
  
  cpp: `#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    // Your code here
    return 0;
}`,
  
  c: `#include <stdio.h>
#include <stdlib.h>

int main() {
    // Your code here
    return 0;
}`
};

class Judge0Service {
  constructor() {
    this.apiClient = axios.create({
      baseURL: JUDGE0_API_URL,
      headers: {
        'Content-Type': 'application/json',
        'X-RapidAPI-Key': JUDGE0_API_KEY,
        'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com'
      },
      timeout: 30000 // 30 seconds timeout
    });
  }

  /**
   * Submit code for execution
   * @param {string} code - Source code
   * @param {string} language - Programming language
   * @param {string} input - Input data
   * @param {number} timeLimit - Time limit in seconds
   * @param {number} memoryLimit - Memory limit in KB
   * @returns {Promise<Object>} Execution result
   */
  async executeCode(code, language, input = '', timeLimit = 2, memoryLimit = 128000) {
    try {
      const languageId = LANGUAGE_IDS[language.toLowerCase()];
      
      if (!languageId) {
        throw new Error(`Unsupported language: ${language}`);
      }

      // Submit code for execution
      const submissionData = {
        source_code: Buffer.from(code).toString('base64'),
        language_id: languageId,
        stdin: input ? Buffer.from(input).toString('base64') : '',
        cpu_time_limit: timeLimit,
        memory_limit: memoryLimit,
        wall_time_limit: timeLimit + 1,
        max_processes_and_or_threads: 60,
        enable_per_process_and_thread_time_limit: false,
        enable_per_process_and_thread_memory_limit: false,
        max_file_size: 1024 // 1MB
      };

      console.log('🚀 Submitting code to Judge0...');
      
      // Submit and wait for result
      const response = await this.apiClient.post('/submissions?wait=true', submissionData);
      
      const result = response.data;
      console.log('✅ Judge0 execution completed:', result.status?.description);

      return this.formatResult(result);
      
    } catch (error) {
      console.error('❌ Judge0 execution error:', error.message);
      
      if (error.response) {
        console.error('Judge0 API Error:', error.response.data);
        throw new Error(`Judge0 API Error: ${error.response.data.message || 'Unknown error'}`);
      }
      
      throw new Error(`Code execution failed: ${error.message}`);
    }
  }

  /**
   * Format Judge0 result for our application
   * @param {Object} result - Raw Judge0 result
   * @returns {Object} Formatted result
   */
  formatResult(result) {
    const status = result.status?.description || 'Unknown';
    const stdout = result.stdout ? Buffer.from(result.stdout, 'base64').toString() : '';
    const stderr = result.stderr ? Buffer.from(result.stderr, 'base64').toString() : '';
    const compileOutput = result.compile_output ? Buffer.from(result.compile_output, 'base64').toString() : '';
    
    return {
      success: status === 'Accepted',
      status: status,
      output: stdout,
      error: stderr || compileOutput,
      executionTime: result.time ? parseFloat(result.time) * 1000 : 0, // Convert to milliseconds
      memoryUsed: result.memory || 0, // KB
      statusId: result.status?.id,
      
      // Additional metadata
      cpuTime: result.cpu_time,
      wallTime: result.wall_time,
      exitCode: result.exit_code,
      exitSignal: result.exit_signal
    };
  }

  /**
   * Run code against multiple test cases
   * @param {string} code - Source code
   * @param {string} language - Programming language
   * @param {Array} testCases - Array of {input, expectedOutput}
   * @param {number} timeLimit - Time limit per test case
   * @param {number} memoryLimit - Memory limit
   * @returns {Promise<Object>} Test results
   */
  async runTestCases(code, language, testCases, timeLimit = 2, memoryLimit = 128000) {
    const results = [];
    let passedCount = 0;
    let totalExecutionTime = 0;
    let maxMemoryUsed = 0;

    console.log(`🧪 Running ${testCases.length} test cases...`);

    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      
      try {
        const result = await this.executeCode(code, language, testCase.input, timeLimit, memoryLimit);
        
        // Normalize outputs for comparison (trim whitespace)
        const actualOutput = result.output.trim();
        const expectedOutput = testCase.expectedOutput.trim();
        const passed = actualOutput === expectedOutput;
        
        if (passed) passedCount++;
        
        totalExecutionTime += result.executionTime;
        maxMemoryUsed = Math.max(maxMemoryUsed, result.memoryUsed);

        results.push({
          testCaseIndex: i,
          input: testCase.input,
          expectedOutput: expectedOutput,
          actualOutput: actualOutput,
          passed: passed,
          executionTime: result.executionTime,
          memoryUsed: result.memoryUsed,
          error: result.error,
          status: result.status
        });

        console.log(`Test Case ${i + 1}: ${passed ? '✅ PASS' : '❌ FAIL'}`);
        
      } catch (error) {
        console.error(`Test Case ${i + 1}: ❌ ERROR -`, error.message);
        
        results.push({
          testCaseIndex: i,
          input: testCase.input,
          expectedOutput: testCase.expectedOutput,
          actualOutput: '',
          passed: false,
          executionTime: 0,
          memoryUsed: 0,
          error: error.message,
          status: 'Runtime Error'
        });
      }
    }

    return {
      results,
      summary: {
        totalTestCases: testCases.length,
        passedTestCases: passedCount,
        failedTestCases: testCases.length - passedCount,
        successRate: Math.round((passedCount / testCases.length) * 100),
        totalExecutionTime,
        maxMemoryUsed
      }
    };
  }

  /**
   * Get available languages from Judge0
   * @returns {Promise<Array>} Available languages
   */
  async getAvailableLanguages() {
    try {
      const response = await this.apiClient.get('/languages');
      return response.data;
    } catch (error) {
      console.error('Error fetching languages:', error.message);
      return Object.keys(LANGUAGE_IDS).map(lang => ({ name: lang, id: LANGUAGE_IDS[lang] }));
    }
  }

  /**
   * Get system info from Judge0
   * @returns {Promise<Object>} System information
   */
  async getSystemInfo() {
    try {
      const response = await this.apiClient.get('/system_info');
      return response.data;
    } catch (error) {
      console.error('Error fetching system info:', error.message);
      return null;
    }
  }
}

// Export singleton instance
export default new Judge0Service();
