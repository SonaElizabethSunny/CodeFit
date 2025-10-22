import React, { useState, useEffect, useContext, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';
import Editor from '@monaco-editor/react';

const CandidateCodingInterface = () => {
  const { testId } = useParams();
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();
  const timerRef = useRef(null);

  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [testStarted, setTestStarted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Code editor state
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('python');
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [customInput, setCustomInput] = useState('');

  // Submissions tracking
  const [submissions, setSubmissions] = useState({});

  // Security tracking
  const [tabSwitches, setTabSwitches] = useState(0);
  const [fullScreenExits, setFullScreenExits] = useState(0);

  // Code templates
  const codeTemplates = {
    python: '# Write your solution here\ndef solve():\n    pass\n\n# Example usage\nif __name__ == "__main__":\n    solve()',
    javascript: '// Write your solution here\nfunction solve() {\n    // Your code here\n}\n\n// Example usage\nsolve();',
    java: 'import java.util.*;\nimport java.io.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        Scanner scanner = new Scanner(System.in);\n        // Your code here\n        scanner.close();\n    }\n}',
    cpp: '#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\nint main() {\n    // Your code here\n    return 0;\n}'
  };

  // Fetch test data
  useEffect(() => {
    fetchTest();
  }, [testId]);

  // Timer effect
  useEffect(() => {
    if (testStarted && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [testStarted, timeRemaining]);

  // Security monitoring
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && testStarted) {
        setTabSwitches(prev => prev + 1);
        if (tabSwitches >= 5) {
          alert('Too many tab switches detected. Test may be auto-submitted.');
        }
      }
    };

    const handleFullScreenChange = () => {
      if (!document.fullscreenElement && testStarted) {
        setFullScreenExits(prev => prev + 1);
        if (fullScreenExits >= 3) {
          alert('Please stay in fullscreen mode during the test.');
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullScreenChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
    };
  }, [testStarted, tabSwitches, fullScreenExits]);

  const fetchTest = async () => {
    try {
      setLoading(true);
      const response = await fetchAPI(`/api/coding-tests/${testId}`, 'GET', null, token);
      
      if (response.success) {
        setTest(response.data);
        
        if (response.data.isAccessible) {
          const duration = response.data.duration * 60; // Convert to seconds
          setTimeRemaining(duration);
          initializeSubmissions(response.data.questions);
        }
      } else {
        setError(response.message || 'Failed to fetch test');
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch test');
    } finally {
      setLoading(false);
    }
  };

  const initializeSubmissions = (questions) => {
    const initialSubmissions = {};
    questions.forEach(question => {
      initialSubmissions[question._id] = {
        code: codeTemplates.python,
        language: 'python'
      };
    });
    setSubmissions(initialSubmissions);
  };

  const startTest = async () => {
    if (test.fullScreenRequired) {
      try {
        await document.documentElement.requestFullscreen();
      } catch (err) {
        alert('Fullscreen mode is required for this test.');
        return;
      }
    }

    setTestStarted(true);
    loadQuestion(0);
  };

  const loadQuestion = (index) => {
    setCurrentQuestionIndex(index);
    const question = test.questions[index];
    const submission = submissions[question._id];
    
    if (submission) {
      setCode(submission.code);
      setLanguage(submission.language);
    } else {
      const defaultLang = question.languagesAllowed[0] || 'python';
      setCode(codeTemplates[defaultLang]);
      setLanguage(defaultLang);
    }
    
    setOutput('');
    setCustomInput(question.sampleInput || '');
  };

  const saveCurrentSubmission = () => {
    if (!test || !test.questions[currentQuestionIndex]) return;
    
    const questionId = test.questions[currentQuestionIndex]._id;
    setSubmissions(prev => ({
      ...prev,
      [questionId]: {
        code,
        language
      }
    }));
  };

  const runCode = async () => {
    if (!code.trim()) {
      alert('Please write some code first');
      return;
    }

    setIsRunning(true);
    setOutput('Running code...');

    try {
      const response = await fetchAPI('/api/coding-tests/run-code', 'POST', {
        code,
        language,
        input: customInput
      }, token);

      if (response.success) {
        const result = response.data;
        if (result.success) {
          setOutput(result.output || 'No output');
        } else {
          setOutput(`Error: ${result.error || 'Unknown error'}`);
        }
      } else {
        setOutput(`Error: ${response.message}`);
      }
    } catch (error) {
      setOutput(`Error: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const submitTest = async () => {
    if (!window.confirm('Are you sure you want to submit the test? This action cannot be undone.')) {
      return;
    }

    setSubmitting(true);

    try {
      // Save current question before submitting
      saveCurrentSubmission();

      // Prepare submission data
      const questionSubmissions = test.questions.map(question => ({
        questionId: question._id,
        code: submissions[question._id]?.code || '',
        language: submissions[question._id]?.language || 'python'
      }));

      const response = await fetchAPI(`/api/coding-tests/${testId}/submit`, 'POST', {
        questionSubmissions
      }, token);

      if (response.success) {
        alert('Test submitted successfully!');
        navigate('/candidate/dashboard');
      } else {
        alert(response.message || 'Failed to submit test');
      }
    } catch (error) {
      alert('Failed to submit test: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = async () => {
    alert('Time is up! Auto-submitting your test...');
    await submitTest();
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimerColor = () => {
    if (timeRemaining > 1800) return 'text-green-600'; // > 30 minutes
    if (timeRemaining > 600) return 'text-yellow-600';  // > 10 minutes
    return 'text-red-600'; // < 10 minutes
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading test...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/candidate/dashboard')}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Test Not Found</h2>
          <p className="text-gray-600 mb-4">The requested test could not be found.</p>
          <button
            onClick={() => navigate('/candidate/dashboard')}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Test not started yet
  if (!testStarted) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="py-8">
          <div className="max-w-4xl mx-auto px-6">
            <div className="bg-white rounded-lg shadow-sm border p-8">
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">{test.title}</h1>
                <p className="text-gray-600 text-lg">{test.description}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Test Details</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>Duration: {test.duration} minutes</li>
                    <li>Questions: {test.questionCount || test.questions?.length}</li>
                    <li>Total Marks: {test.totalMarks}</li>
                    <li>Languages: {test.allowedLanguages?.join(', ')}</li>
                  </ul>
                </div>

                <div className="bg-blue-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Instructions</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• Read each question carefully</li>
                    <li>• Test your code before submitting</li>
                    <li>• You can switch between questions</li>
                    <li>• Auto-submit when time expires</li>
                  </ul>
                </div>
              </div>

              {test.currentStatus === 'upcoming' && (
                <div className="text-center">
                  <div className="text-yellow-600 text-6xl mb-4">⏰</div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Test Not Started</h2>
                  <p className="text-gray-600">This test will be available at the scheduled time.</p>
                </div>
              )}

              {test.currentStatus === 'completed' && (
                <div className="text-center">
                  <div className="text-red-600 text-6xl mb-4">⏰</div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Test Completed</h2>
                  <p className="text-gray-600">This test has ended and is no longer available.</p>
                </div>
              )}

              {test.isAccessible && (
                <div className="text-center">
                  <button
                    onClick={startTest}
                    className="px-8 py-3 bg-green-600 text-white text-lg font-semibold rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Start Test
                  </button>
                  {test.fullScreenRequired && (
                    <p className="mt-2 text-sm text-gray-500">
                      This test requires fullscreen mode
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = test.questions[currentQuestionIndex];

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-bold">{test.title}</h1>
            <span className="text-gray-400">|</span>
            <span className="text-gray-300">
              Question {currentQuestionIndex + 1} of {test.questions.length}
            </span>
          </div>

          <div className="flex items-center space-x-6">
            <div className={`text-2xl font-bold ${getTimerColor()}`}>
              {formatTime(timeRemaining)}
            </div>
            <button
              onClick={submitTest}
              disabled={submitting}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Test'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex h-screen">
        {/* Left Panel - Problem Description */}
        <div className="w-1/2 bg-gray-800 border-r border-gray-700 overflow-y-auto">
          <div className="p-6">
            {/* Question Navigation */}
            <div className="mb-6">
              <div className="flex flex-wrap gap-2">
                {test.questions.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      saveCurrentSubmission();
                      loadQuestion(index);
                    }}
                    className={`w-10 h-10 rounded-md text-sm font-medium transition-colors ${
                      index === currentQuestionIndex
                        ? 'bg-indigo-600 text-white'
                        : submissions[test.questions[index]._id]?.code !== codeTemplates[submissions[test.questions[index]._id]?.language || 'python']
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Problem Details */}
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">{currentQuestion.title}</h2>
                <div className="flex items-center space-x-4 text-sm">
                  <span className={`px-2 py-1 rounded-full ${
                    currentQuestion.difficulty === 'Easy' ? 'bg-green-600' :
                    currentQuestion.difficulty === 'Medium' ? 'bg-yellow-600' : 'bg-red-600'
                  }`}>
                    {currentQuestion.difficulty}
                  </span>
                  <span className="text-gray-400">{currentQuestion.marks} marks</span>
                  <span className="text-gray-400">{currentQuestion.timeLimit}s limit</span>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Problem Description</h3>
                <div className="text-gray-300 whitespace-pre-wrap">
                  {currentQuestion.description}
                </div>
              </div>

              {currentQuestion.sampleInput && (
                <div>
                  <h3 className="text-lg font-semibold mb-2">Sample Input</h3>
                  <pre className="bg-gray-900 p-3 rounded-md text-green-400 text-sm">
                    {currentQuestion.sampleInput}
                  </pre>
                </div>
              )}

              {currentQuestion.sampleOutput && (
                <div>
                  <h3 className="text-lg font-semibold mb-2">Sample Output</h3>
                  <pre className="bg-gray-900 p-3 rounded-md text-green-400 text-sm">
                    {currentQuestion.sampleOutput}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Panel - Code Editor */}
        <div className="w-1/2 flex flex-col">
          {/* Editor Header */}
          <div className="bg-gray-800 border-b border-gray-700 px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <select
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    setCode(codeTemplates[e.target.value] || '');
                  }}
                  className="bg-gray-700 text-white px-3 py-1 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {currentQuestion.languagesAllowed.map(lang => (
                    <option key={lang} value={lang}>
                      {lang.charAt(0).toUpperCase() + lang.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={runCode}
                disabled={isRunning}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {isRunning ? 'Running...' : 'Run Code'}
              </button>
            </div>
          </div>

          {/* Code Editor */}
          <div className="flex-1">
            <Editor
              height="60%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value || '')}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                lineNumbers: 'on',
                roundedSelection: false,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                wordWrap: 'on'
              }}
            />
          </div>

          {/* Input/Output Panel */}
          <div className="h-40 bg-gray-800 border-t border-gray-700">
            <div className="flex h-full">
              <div className="w-1/2 border-r border-gray-700">
                <div className="p-3 border-b border-gray-700">
                  <h4 className="text-sm font-semibold">Custom Input</h4>
                </div>
                <textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="w-full h-24 bg-gray-900 text-white p-3 resize-none focus:outline-none text-sm font-mono"
                  placeholder="Enter custom input for testing..."
                />
              </div>
              <div className="w-1/2">
                <div className="p-3 border-b border-gray-700">
                  <h4 className="text-sm font-semibold">Output</h4>
                </div>
                <pre className="w-full h-24 bg-gray-900 text-green-400 p-3 overflow-auto text-sm font-mono">
                  {output || 'Run your code to see output...'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CandidateCodingInterface;
