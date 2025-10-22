/**
 * Test script for Code Run API endpoints
 * This demonstrates how to use the HackerRank-like code execution feature
 * 
 * Prerequisites:
 * 1. Server must be running (npm start)
 * 2. You need a valid candidate JWT token
 * 3. You need an active test session token
 * 4. Judge0 API must be configured in .env
 */

import axios from 'axios';

// Configuration
const BASE_URL = 'http://localhost:5000';
const CANDIDATE_TOKEN = 'your-candidate-jwt-token-here'; // Replace with actual token
const SESSION_TOKEN = 'your-session-token-here'; // Replace with actual session token
const QUESTION_ID = 'your-question-id-here'; // Replace with actual question ID

// API client with authentication
const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${CANDIDATE_TOKEN}`
  }
});

// Test 1: Run code against sample test cases
async function testRunCode() {
  console.log('\n🧪 Test 1: Running code against sample test cases...\n');
  
  const pythonCode = `
n = int(input())
result = sum(range(n + 1))
print(result)
`.trim();

  try {
    const response = await api.post('/api/code-run/run', {
      sessionToken: SESSION_TOKEN,
      questionId: QUESTION_ID,
      code: pythonCode,
      language: 'python'
    });

    console.log('✅ Code executed successfully!');
    console.log('\n📊 Results:');
    console.log('─'.repeat(50));
    
    const { results } = response.data;
    
    // Display test case results
    results.testCases.forEach(tc => {
      console.log(`\nTest Case #${tc.testCaseNumber}: ${tc.status}`);
      console.log(`  Input: ${tc.input}`);
      console.log(`  Expected: ${tc.expectedOutput}`);
      console.log(`  Got: ${tc.actualOutput}`);
      console.log(`  Time: ${tc.executionTime} | Memory: ${tc.memoryUsed}`);
      if (tc.error) {
        console.log(`  Error: ${tc.error}`);
      }
    });

    // Display summary
    console.log('\n' + '─'.repeat(50));
    console.log('📈 Summary:');
    console.log(`  Total: ${results.summary.totalTestCases}`);
    console.log(`  Passed: ${results.summary.passedTestCases}`);
    console.log(`  Failed: ${results.summary.failedTestCases}`);
    console.log(`  Success Rate: ${results.summary.successRate}%`);
    console.log(`  Total Time: ${results.summary.totalExecutionTime}`);
    console.log(`  Max Memory: ${results.summary.maxMemoryUsed}`);
    console.log(`\n🎯 Verdict: ${results.verdict}`);
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

// Test 2: Submit code for final evaluation
async function testSubmitCode() {
  console.log('\n🧪 Test 2: Submitting code for final evaluation...\n');
  
  const javascriptCode = `
const readline = require('readline');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.on('line', (line) => {
  const n = parseInt(line);
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    sum += i;
  }
  console.log(sum);
  rl.close();
});
`.trim();

  try {
    const response = await api.post('/api/code-run/submit', {
      sessionToken: SESSION_TOKEN,
      questionId: QUESTION_ID,
      code: javascriptCode,
      language: 'javascript'
    });

    console.log('✅ Code submitted successfully!');
    console.log('\n📊 Submission Results:');
    console.log('─'.repeat(50));
    
    const { results } = response.data;
    
    console.log(`\n🏆 Score: ${results.score}/${results.maxScore} (${results.percentage}%)`);
    console.log(`🎯 Verdict: ${results.verdict}`);
    console.log(`📝 Status: ${results.status}`);
    
    // Sample test cases
    console.log('\n📝 Sample Test Cases:');
    console.log(`  Passed: ${results.sampleTestCases.passed}/${results.sampleTestCases.total}`);
    
    // Hidden test cases
    console.log('\n🔒 Hidden Test Cases:');
    console.log(`  ${results.hiddenTestCases.message}`);
    
    // Summary
    console.log('\n📈 Overall Summary:');
    console.log(`  Total Tests: ${results.summary.totalTestCases}`);
    console.log(`  Passed: ${results.summary.passedTestCases}`);
    console.log(`  Failed: ${results.summary.failedTestCases}`);
    console.log(`  Success Rate: ${results.summary.successRate}%`);
    console.log(`  Total Time: ${results.summary.totalExecutionTime}`);
    console.log(`  Max Memory: ${results.summary.maxMemoryUsed}`);
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

// Test 3: Run code with custom input
async function testCustomInput() {
  console.log('\n🧪 Test 3: Running code with custom input...\n');
  
  const cppCode = `
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int sum = 0;
    for (int i = 0; i <= n; i++) {
        sum += i;
    }
    cout << sum << endl;
    return 0;
}
`.trim();

  try {
    const response = await api.post('/api/code-run/custom', {
      sessionToken: SESSION_TOKEN,
      questionId: QUESTION_ID,
      code: cppCode,
      language: 'cpp',
      customInput: '100'
    });

    console.log('✅ Custom input executed successfully!');
    console.log('\n📊 Result:');
    console.log('─'.repeat(50));
    
    const { result } = response.data;
    
    console.log(`Input: ${result.input}`);
    console.log(`Output: ${result.output}`);
    console.log(`Time: ${result.executionTime}`);
    console.log(`Memory: ${result.memoryUsed}`);
    console.log(`Status: ${result.status}`);
    
    if (result.error) {
      console.log(`Error: ${result.error}`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

// Test 4: Test error handling (invalid code)
async function testErrorHandling() {
  console.log('\n🧪 Test 4: Testing error handling...\n');
  
  const invalidPythonCode = `
def invalid_function()
    print("Missing colon")
    return sum
`.trim();

  try {
    const response = await api.post('/api/code-run/run', {
      sessionToken: SESSION_TOKEN,
      questionId: QUESTION_ID,
      code: invalidPythonCode,
      language: 'python'
    });

    console.log('Response:', response.data);
    
  } catch (error) {
    console.log('✅ Error handling works correctly!');
    console.log('Error caught:', error.response?.data || error.message);
  }
}

// Test 5: Check health endpoint
async function testHealthCheck() {
  console.log('\n🧪 Test 5: Checking health endpoint...\n');
  
  try {
    const response = await axios.get(`${BASE_URL}/api/code-run/health`);
    console.log('✅ Health check passed!');
    console.log(response.data);
  } catch (error) {
    console.error('❌ Health check failed:', error.message);
  }
}

// Run all tests
async function runAllTests() {
  console.log('═'.repeat(60));
  console.log('🚀 CodeFit - Code Run API Test Suite');
  console.log('═'.repeat(60));

  // Check if configuration is set
  if (CANDIDATE_TOKEN === 'your-candidate-jwt-token-here') {
    console.log('\n⚠️  WARNING: Please update the configuration in this file:');
    console.log('   - CANDIDATE_TOKEN');
    console.log('   - SESSION_TOKEN');
    console.log('   - QUESTION_ID');
    console.log('\n💡 To get these values:');
    console.log('   1. Register/login as a candidate');
    console.log('   2. Start a test to get session token');
    console.log('   3. Use a question ID from the test');
    console.log('\n');
    
    // Still run health check
    await testHealthCheck();
    
    console.log('\n═'.repeat(60));
    console.log('⚠️  Other tests skipped due to missing configuration');
    console.log('═'.repeat(60));
    return;
  }

  // Run health check first
  await testHealthCheck();

  // Add delay between tests
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  // Run main tests
  await delay(1000);
  await testRunCode();
  
  await delay(2000);
  await testCustomInput();
  
  await delay(2000);
  await testSubmitCode();
  
  await delay(2000);
  await testErrorHandling();

  console.log('\n═'.repeat(60));
  console.log('✅ All tests completed!');
  console.log('═'.repeat(60));
}

// Execute tests
runAllTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
