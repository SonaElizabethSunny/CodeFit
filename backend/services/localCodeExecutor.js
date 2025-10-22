import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const execAsync = promisify(exec);

class LocalCodeExecutor {
  constructor() {
    this.tempDir = path.join(os.tmpdir(), 'codefit-executions');
    this.ensureTempDir();
  }

  async ensureTempDir() {
    try {
      await fs.mkdir(this.tempDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create temp directory:', error);
    }
  }

  /**
   * Execute Python code locally
   */
  async executePython(code, input = '', timeLimit = 5) {
    const timestamp = Date.now();
    const fileName = `code_${timestamp}.py`;
    const filePath = path.join(this.tempDir, fileName);
    const inputFileName = `input_${timestamp}.txt`;
    const inputFilePath = path.join(this.tempDir, inputFileName);

    try {
      // Write code to file
      await fs.writeFile(filePath, code);

      // Write input to file if provided
      if (input) {
        await fs.writeFile(inputFilePath, input);
      }

      // Execute with timeout
      const command = input
        ? `python "${filePath}" < "${inputFilePath}"`
        : `python "${filePath}"`;

      const startTime = Date.now();
      const { stdout, stderr } = await execAsync(command, {
        timeout: timeLimit * 1000,
        maxBuffer: 1024 * 1024 // 1MB buffer
      });
      const executionTime = Date.now() - startTime;

      // Clean up files
      await this.cleanup([filePath, inputFilePath]);

      return {
        success: !stderr,
        output: stdout,
        error: stderr,
        executionTime,
        status: stderr ? 'Runtime Error' : 'Accepted'
      };
    } catch (error) {
      // Clean up files even on error
      await this.cleanup([filePath, inputFilePath]);

      if (error.killed) {
        return {
          success: false,
          output: '',
          error: 'Time Limit Exceeded',
          executionTime: timeLimit * 1000,
          status: 'Time Limit Exceeded'
        };
      }

      return {
        success: false,
        output: '',
        error: error.message || 'Execution failed',
        executionTime: 0,
        status: 'Runtime Error'
      };
    }
  }

  /**
   * Execute JavaScript code locally
   */
  async executeJavaScript(code, input = '', timeLimit = 5) {
    const timestamp = Date.now();
    const fileName = `code_${timestamp}.js`;
    const filePath = path.join(this.tempDir, fileName);

    try {
      // Wrap code to handle stdin
      const wrappedCode = `
const readline = require('readline');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

const input = [];
rl.on('line', (line) => {
  input.push(line);
});

rl.on('close', () => {
  ${code}
});
`;

      await fs.writeFile(filePath, wrappedCode);

      const command = `node "${filePath}"`;
      const startTime = Date.now();
      
      const { stdout, stderr } = await execAsync(command, {
        input: input,
        timeout: timeLimit * 1000,
        maxBuffer: 1024 * 1024
      });
      
      const executionTime = Date.now() - startTime;

      await this.cleanup([filePath]);

      return {
        success: !stderr,
        output: stdout,
        error: stderr,
        executionTime,
        status: stderr ? 'Runtime Error' : 'Accepted'
      };
    } catch (error) {
      await this.cleanup([filePath]);

      if (error.killed) {
        return {
          success: false,
          output: '',
          error: 'Time Limit Exceeded',
          executionTime: timeLimit * 1000,
          status: 'Time Limit Exceeded'
        };
      }

      return {
        success: false,
        output: '',
        error: error.message || 'Execution failed',
        executionTime: 0,
        status: 'Runtime Error'
      };
    }
  }

  /**
   * Main execution method that routes to appropriate executor
   */
  async executeCode(code, language, input = '', timeLimit = 5) {
    console.log(`🚀 Executing ${language} code locally...`);

    try {
      let result;

      switch (language.toLowerCase()) {
        case 'python':
          result = await this.executePython(code, input, timeLimit);
          break;
        case 'javascript':
          result = await this.executeJavaScript(code, input, timeLimit);
          break;
        default:
          return {
            success: false,
            output: '',
            error: `Language ${language} is not supported for local execution. Supported: Python, JavaScript`,
            executionTime: 0,
            status: 'Unsupported Language'
          };
      }

      console.log(`✅ Local execution completed: ${result.status}`);
      return result;

    } catch (error) {
      console.error(`❌ Local execution error:`, error);
      return {
        success: false,
        output: '',
        error: error.message,
        executionTime: 0,
        status: 'Runtime Error'
      };
    }
  }

  /**
   * Normalize output for comparison
   */
  normalizeOutput(output) {
    if (!output) return '';
    
    return output
      .trim()                          // Remove leading/trailing whitespace
      .replace(/\r\n/g, '\n')          // Normalize Windows line endings
      .replace(/\r/g, '\n')            // Normalize Mac line endings
      .replace(/\s+$/gm, '')           // Remove trailing whitespace from each line
      .replace(/\n+$/, '');            // Remove trailing newlines
  }

  /**
   * Run code against multiple test cases
   */
  async runTestCases(code, language, testCases, timeLimit = 5) {
    const results = [];
    let passedCount = 0;

    console.log(`🧪 Running ${testCases.length} test cases locally...`);

    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];

      try {
        const result = await this.executeCode(code, language, testCase.input, timeLimit);

        // Normalize outputs for comparison
        const actualOutput = this.normalizeOutput(result.output);
        const expectedOutput = this.normalizeOutput(testCase.expectedOutput);
        
        // Compare outputs - case-sensitive, whitespace-normalized
        const passed = actualOutput === expectedOutput;

        if (passed) passedCount++;

        results.push({
          testCaseIndex: i,
          input: testCase.input,
          expectedOutput: expectedOutput,
          actualOutput: actualOutput,
          passed: passed,
          executionTime: result.executionTime,
          error: result.error,
          status: result.status
        });

        if (passed) {
          console.log(`Test Case ${i + 1}: ✅ PASS`);
        } else {
          console.log(`Test Case ${i + 1}: ❌ FAIL`);
          console.log(`  Expected (${expectedOutput.length} chars): "${expectedOutput}"`);
          console.log(`  Actual   (${actualOutput.length} chars): "${actualOutput}"`);
          
          // Show character-by-character comparison for debugging
          if (expectedOutput.length < 100 && actualOutput.length < 100) {
            console.log(`  Expected bytes:`, Buffer.from(expectedOutput).toString('hex'));
            console.log(`  Actual bytes:  `, Buffer.from(actualOutput).toString('hex'));
          }
        }

      } catch (error) {
        console.error(`Test Case ${i + 1}: ❌ ERROR -`, error.message);

        results.push({
          testCaseIndex: i,
          input: testCase.input,
          expectedOutput: testCase.expectedOutput,
          actualOutput: '',
          passed: false,
          executionTime: 0,
          error: error.message,
          status: 'Runtime Error'
        });
      }
    }

    console.log(`📊 Test Summary: ${passedCount}/${testCases.length} passed`);

    return {
      results,
      summary: {
        totalTestCases: testCases.length,
        passedTestCases: passedCount,
        failedTestCases: testCases.length - passedCount,
        successRate: Math.round((passedCount / testCases.length) * 100)
      }
    };
  }

  /**
   * Clean up temporary files
   */
  async cleanup(filePaths) {
    for (const filePath of filePaths) {
      try {
        await fs.unlink(filePath);
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  }
}

export default new LocalCodeExecutor();
