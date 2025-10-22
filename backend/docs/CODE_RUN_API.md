# Code Run API Documentation

## Overview
This API provides HackerRank-like functionality for candidates to run and test their code during technical assessments. Candidates can:
- Run code against sample test cases before submission
- Submit code for final evaluation (including hidden test cases)
- Test code with custom inputs

## Authentication
All endpoints require candidate authentication. Include the JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## Endpoints

### 1. Run Code (Sample Test Cases)
**Endpoint:** `POST /api/code-run/run`

**Description:** Execute code against sample test cases only (visible to candidates). This allows candidates to test their solution before final submission.

**Request Body:**
```json
{
  "sessionToken": "string (required) - Active test session token",
  "questionId": "string (required) - MongoDB ObjectId of the question",
  "code": "string (required) - Source code to execute",
  "language": "string (required) - Programming language (python, javascript, java, cpp, c)"
}
```

**Response (Success - 200):**
```json
{
  "success": true,
  "message": "Code executed successfully",
  "results": {
    "testCases": [
      {
        "testCaseNumber": 1,
        "status": "Passed",
        "input": "5\n1 2 3 4 5",
        "expectedOutput": "15",
        "actualOutput": "15",
        "passed": true,
        "executionTime": "45.23ms",
        "memoryUsed": "12.34KB",
        "error": null
      }
    ],
    "summary": {
      "totalTestCases": 3,
      "passedTestCases": 2,
      "failedTestCases": 1,
      "successRate": 67,
      "totalExecutionTime": "123.45ms",
      "averageExecutionTime": "41.15ms",
      "maxMemoryUsed": "15.67KB"
    },
    "verdict": "Some test cases failed",
    "status": "partial",
    "language": "python",
    "compilationOutput": null
  }
}
```

**Error Responses:**
- `400 Bad Request` - Missing required fields or validation error
- `401 Unauthorized` - Invalid or expired session
- `404 Not Found` - Question not found
- `408 Request Timeout` - Code execution timeout
- `500 Internal Server Error` - Execution failed

---

### 2. Submit Code (Final Evaluation)
**Endpoint:** `POST /api/code-run/submit`

**Description:** Submit code for final evaluation. Runs against ALL test cases including hidden ones. This is the final submission for a coding question.

**Request Body:**
```json
{
  "sessionToken": "string (required)",
  "questionId": "string (required)",
  "code": "string (required)",
  "language": "string (required)"
}
```

**Response (Success - 200):**
```json
{
  "success": true,
  "message": "Code submitted successfully",
  "results": {
    "score": 85,
    "maxScore": 100,
    "percentage": 85,
    "verdict": "17/20 test cases passed",
    "sampleTestCases": {
      "results": [
        {
          "testCaseNumber": 1,
          "status": "Passed",
          "input": "5",
          "expectedOutput": "120",
          "actualOutput": "120",
          "passed": true,
          "executionTime": "23.45ms",
          "memoryUsed": "10.23KB"
        }
      ],
      "passed": 5,
      "total": 5
    },
    "hiddenTestCases": {
      "passed": 12,
      "total": 15,
      "message": "12/15 hidden test cases passed"
    },
    "summary": {
      "totalTestCases": 20,
      "passedTestCases": 17,
      "failedTestCases": 3,
      "successRate": 85,
      "totalExecutionTime": "456.78ms",
      "maxMemoryUsed": "18.90KB"
    },
    "status": "wrong_answer"
  }
}
```

**Status Values:**
- `accepted` - All test cases passed
- `wrong_answer` - Some test cases failed
- `compilation_error` - Code failed to compile
- `runtime_error` - Runtime error occurred
- `timeout` - Execution time limit exceeded

---

### 3. Run Custom Input
**Endpoint:** `POST /api/code-run/custom`

**Description:** Run code with custom input provided by the candidate. Useful for debugging and testing edge cases.

**Request Body:**
```json
{
  "sessionToken": "string (required)",
  "questionId": "string (required)",
  "code": "string (required)",
  "language": "string (required)",
  "customInput": "string (required) - Custom input to test with"
}
```

**Response (Success - 200):**
```json
{
  "success": true,
  "message": "Custom input executed successfully",
  "result": {
    "input": "10\n1 2 3 4 5 6 7 8 9 10",
    "output": "55",
    "executionTime": "34.56ms",
    "memoryUsed": "11.23KB",
    "error": null,
    "status": "Success"
  }
}
```

---

## Supported Languages

| Language   | Language Code | Time Limit | Memory Limit |
|------------|---------------|------------|--------------|
| Python 3   | `python`      | 5 seconds  | 128 MB       |
| JavaScript | `javascript`  | 5 seconds  | 128 MB       |
| Java       | `java`        | 10 seconds | 256 MB       |
| C++        | `cpp`         | 5 seconds  | 128 MB       |
| C          | `c`           | 5 seconds  | 128 MB       |

---

## Test Case Structure

Questions in the system have test cases with the following properties:

```javascript
{
  input: "string - Input for the test case",
  expectedOutput: "string - Expected output",
  isHidden: "boolean - Whether this is a hidden test case",
  weight: "number - Weight for scoring (default: 1)"
}
```

- **Sample Test Cases**: `isHidden: false` - Visible to candidates, used in `/run` endpoint
- **Hidden Test Cases**: `isHidden: true` - Only run during final submission

---

## Workflow Example

### Step-by-step candidate workflow:

1. **Start Test Session**
   ```javascript
   // Candidate starts test and receives sessionToken
   POST /api/candidate-tests/start/:testId
   ```

2. **Write Code & Test with Sample Cases**
   ```javascript
   // Run code multiple times against sample test cases
   POST /api/code-run/run
   {
     "sessionToken": "abc123...",
     "questionId": "question1",
     "code": "def solution(n): return sum(range(n+1))",
     "language": "python"
   }
   // Response shows which sample test cases passed/failed
   ```

3. **Test with Custom Input (Optional)**
   ```javascript
   // Test with edge cases
   POST /api/code-run/custom
   {
     "sessionToken": "abc123...",
     "questionId": "question1",
     "code": "def solution(n): return sum(range(n+1))",
     "language": "python",
     "customInput": "100"
   }
   ```

4. **Final Submission**
   ```javascript
   // Submit when satisfied with solution
   POST /api/code-run/submit
   {
     "sessionToken": "abc123...",
     "questionId": "question1",
     "code": "def solution(n): return sum(range(n+1))",
     "language": "python"
   }
   // Response shows score including hidden test cases
   ```

---

## Error Handling

### Common Error Scenarios:

#### 1. Compilation Error
```json
{
  "success": false,
  "message": "Code execution failed",
  "error": "SyntaxError: invalid syntax on line 5"
}
```

#### 2. Runtime Error
```json
{
  "testCaseNumber": 2,
  "status": "Failed",
  "error": "RuntimeError: list index out of range",
  "passed": false
}
```

#### 3. Time Limit Exceeded
```json
{
  "success": false,
  "message": "Code execution timeout",
  "error": "Your code took too long to execute. Please optimize your solution."
}
```

#### 4. Memory Limit Exceeded
```json
{
  "success": false,
  "message": "Memory limit exceeded",
  "error": "Your code used too much memory. Please optimize your solution."
}
```

---

## Security Features

1. **Code Validation**: Dangerous patterns are blocked (e.g., file operations, system calls)
2. **Session Validation**: All requests require valid test session
3. **Sandboxed Execution**: Code runs in isolated Judge0 environment
4. **Resource Limits**: Time and memory limits prevent resource abuse
5. **Activity Tracking**: All code runs are logged in session activities

---

## Rate Limiting

To prevent abuse, consider implementing rate limiting:
- Maximum 10 code runs per minute per candidate
- Maximum 3 final submissions per question

---

## Integration Notes

### Frontend Integration

```javascript
// Example: Run code button handler
const handleRunCode = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/code-run/run', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        sessionToken,
        questionId,
        code: editorValue,
        language: selectedLanguage
      })
    });

    const data = await response.json();
    
    if (data.success) {
      // Display test results
      setTestResults(data.results.testCases);
      setSummary(data.results.summary);
      setVerdict(data.results.verdict);
    } else {
      // Show error
      setError(data.error || data.message);
    }
  } catch (error) {
    console.error('Error running code:', error);
  }
};

// Example: Submit code button handler
const handleSubmitCode = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/code-run/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        sessionToken,
        questionId,
        code: editorValue,
        language: selectedLanguage
      })
    });

    const data = await response.json();
    
    if (data.success) {
      // Show results with score
      setScore(data.results.score);
      setMaxScore(data.results.maxScore);
      setVerdict(data.results.verdict);
      setSampleResults(data.results.sampleTestCases);
      setHiddenResults(data.results.hiddenTestCases);
    }
  } catch (error) {
    console.error('Error submitting code:', error);
  }
};
```

---

## Best Practices

### For Recruiters:
1. Always include at least 2-3 sample test cases (visible)
2. Include 5-10 hidden test cases for thorough evaluation
3. Use weighted test cases for partial credit
4. Set appropriate time and memory limits based on problem complexity

### For Candidates:
1. Test with sample cases before final submission
2. Use custom input to test edge cases
3. Check execution time and memory usage
4. Optimize code if approaching time/memory limits

---

## Troubleshooting

### Issue: Code runs locally but fails on platform
**Solution**: Check for:
- Different language versions
- Missing imports (some are restricted)
- Platform-specific line endings
- Output format (whitespace, newlines)

### Issue: Timeout errors
**Solution**:
- Optimize algorithm complexity
- Remove infinite loops
- Use efficient data structures

### Issue: Memory limit exceeded
**Solution**:
- Reduce memory allocations
- Use generators/iterators
- Clear large data structures when done

---

## API Version
Current Version: 1.0.0
Last Updated: 2025
