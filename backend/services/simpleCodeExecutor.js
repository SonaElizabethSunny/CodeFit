import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SimpleCodeExecutor {
  constructor() {
    this.tempDir = path.join(__dirname, '../temp');
    this.ensureTempDir();
  }

  ensureTempDir() {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async executeCode(code, language, input = '', timeLimit = 5000) {
    try {
      const result = {
        success: false,
        output: '',
        error: '',
        executionTime: 0,
        memoryUsed: 0
      };

      const startTime = Date.now();

      switch (language.toLowerCase()) {
        case 'javascript':
          return await this.executeJavaScript(code, input, timeLimit);
        case 'python':
          return await this.executePython(code, input, timeLimit);
        case 'java':
          return await this.executeJava(code, input, timeLimit);
        default:
          throw new Error(`Unsupported language: ${language}`);
      }
    } catch (error) {
      return {
        success: false,
        output: '',
        error: error.message,
        executionTime: 0,
        memoryUsed: 0
      };
    }
  }

  async executeJavaScript(code, input, timeLimit) {
    return new Promise((resolve) => {
      const fileName = `temp_${Date.now()}.js`;
      const filePath = path.join(this.tempDir, fileName);

      // Wrap code to handle input/output
      const wrappedCode = `
        const readline = require('readline');
        const rl = readline.createInterface({
          input: process.stdin,
          output: process.stdout
        });

        let inputLines = \`${input}\`.split('\\n').filter(line => line.trim() !== '');
        let currentLine = 0;

        function input() {
          return inputLines[currentLine++] || '';
        }

        console.log = (...args) => {
          process.stdout.write(args.join(' ') + '\\n');
        };

        try {
          ${code}
        } catch (error) {
          console.error('Runtime Error:', error.message);
          process.exit(1);
        }
      `;

      fs.writeFileSync(filePath, wrappedCode);

      const startTime = Date.now();
      const child = spawn('node', [filePath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: timeLimit
      });

      let output = '';
      let error = '';

      child.stdout.on('data', (data) => {
        output += data.toString();
      });

      child.stderr.on('data', (data) => {
        error += data.toString();
      });

      child.on('close', (code) => {
        const executionTime = Date.now() - startTime;
        
        // Clean up
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }

        resolve({
          success: code === 0 && !error,
          output: output.trim(),
          error: error.trim(),
          executionTime,
          memoryUsed: 0 // Not easily measurable in Node.js
        });
      });

      child.on('error', (err) => {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        
        resolve({
          success: false,
          output: '',
          error: err.message,
          executionTime: Date.now() - startTime,
          memoryUsed: 0
        });
      });

      // Send input to the process
      if (input) {
        child.stdin.write(input);
      }
      child.stdin.end();
    });
  }

  async executePython(code, input, timeLimit) {
    return new Promise((resolve) => {
      const fileName = `temp_${Date.now()}.py`;
      const filePath = path.join(this.tempDir, fileName);

      // Wrap code to handle input
      const wrappedCode = `
import sys
import io

# Setup input
input_data = """${input}"""
sys.stdin = io.StringIO(input_data)

try:
${code.split('\n').map(line => '    ' + line).join('\n')}
except Exception as e:
    print(f"Runtime Error: {e}", file=sys.stderr)
    sys.exit(1)
      `;

      fs.writeFileSync(filePath, wrappedCode);

      const startTime = Date.now();
      const child = spawn('python', [filePath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: timeLimit
      });

      let output = '';
      let error = '';

      child.stdout.on('data', (data) => {
        output += data.toString();
      });

      child.stderr.on('data', (data) => {
        error += data.toString();
      });

      child.on('close', (code) => {
        const executionTime = Date.now() - startTime;
        
        // Clean up
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }

        resolve({
          success: code === 0 && !error,
          output: output.trim(),
          error: error.trim(),
          executionTime,
          memoryUsed: 0
        });
      });

      child.on('error', (err) => {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        
        resolve({
          success: false,
          output: '',
          error: err.message,
          executionTime: Date.now() - startTime,
          memoryUsed: 0
        });
      });
    });
  }

  async executeJava(code, input, timeLimit) {
    return new Promise((resolve) => {
      const className = 'TempClass' + Date.now();
      const fileName = `${className}.java`;
      const filePath = path.join(this.tempDir, fileName);

      // Wrap code in a class
      const wrappedCode = `
import java.util.*;
import java.io.*;

public class ${className} {
    public static void main(String[] args) {
        try {
            Scanner scanner = new Scanner(System.in);
            ${code}
        } catch (Exception e) {
            System.err.println("Runtime Error: " + e.getMessage());
            System.exit(1);
        }
    }
}
      `;

      fs.writeFileSync(filePath, wrappedCode);

      const startTime = Date.now();
      
      // Compile first
      const compileChild = spawn('javac', [filePath], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let compileError = '';
      compileChild.stderr.on('data', (data) => {
        compileError += data.toString();
      });

      compileChild.on('close', (compileCode) => {
        if (compileCode !== 0) {
          // Compilation failed
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          
          resolve({
            success: false,
            output: '',
            error: 'Compilation Error: ' + compileError,
            executionTime: Date.now() - startTime,
            memoryUsed: 0
          });
          return;
        }

        // Run the compiled class
        const runChild = spawn('java', ['-cp', this.tempDir, className], {
          stdio: ['pipe', 'pipe', 'pipe'],
          timeout: timeLimit
        });

        let output = '';
        let error = '';

        runChild.stdout.on('data', (data) => {
          output += data.toString();
        });

        runChild.stderr.on('data', (data) => {
          error += data.toString();
        });

        runChild.on('close', (runCode) => {
          const executionTime = Date.now() - startTime;
          
          // Clean up
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          const classFile = path.join(this.tempDir, `${className}.class`);
          if (fs.existsSync(classFile)) {
            fs.unlinkSync(classFile);
          }

          resolve({
            success: runCode === 0 && !error,
            output: output.trim(),
            error: error.trim(),
            executionTime,
            memoryUsed: 0
          });
        });

        runChild.on('error', (err) => {
          // Clean up
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          const classFile = path.join(this.tempDir, `${className}.class`);
          if (fs.existsSync(classFile)) {
            fs.unlinkSync(classFile);
          }
          
          resolve({
            success: false,
            output: '',
            error: err.message,
            executionTime: Date.now() - startTime,
            memoryUsed: 0
          });
        });

        // Send input
        if (input) {
          runChild.stdin.write(input);
        }
        runChild.stdin.end();
      });
    });
  }

  async runTestCases(code, language, testCases) {
    const results = [];
    
    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      const result = await this.executeCode(code, language, testCase.input);
      
      const passed = result.success && 
        result.output.trim() === testCase.expectedOutput.trim();
      
      results.push({
        testCaseIndex: i,
        input: testCase.input,
        expectedOutput: testCase.expectedOutput,
        actualOutput: result.output,
        passed,
        executionTime: result.executionTime,
        error: result.error
      });
    }
    
    return results;
  }

  calculateScore(testResults) {
    if (testResults.length === 0) return 0;
    
    const passedTests = testResults.filter(result => result.passed).length;
    return Math.round((passedTests / testResults.length) * 100);
  }
}

export default SimpleCodeExecutor;
