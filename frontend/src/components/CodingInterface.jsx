import React, { useState, useEffect, useRef, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';
import antiCheatService from '../services/antiCheatService';

const CodingInterface = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { token } = useContext(AuthContext);
  const editorRef = useRef(null);
  
  // Test state
  const [test, setTest] = useState(null);
  const [sessionToken, setSessionToken] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Code state
  const [selectedLanguage, setSelectedLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);
  
  // UI state
  const [activeTab, setActiveTab] = useState('problem');
  const [showResults, setShowResults] = useState(false);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Anti-cheat state
  const [focusLost, setFocusLost] = useState(0);
  const [copyAttempts, setCopyAttempts] = useState(0);
  const [pasteAttempts, setPasteAttempts] = useState(0);

  // Initialize test
  useEffect(() => {
    startTest();
    
    // Cleanup on unmount
    return () => {
      antiCheatService.stop();
    };
  }, [testId]);

  // Timer effect
  useEffect(() => {
    if (timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return () => clearInterval(timer);
    }
  }, [timeRemaining]);

  // Anti-cheat monitoring
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchCount(prev => prev + 1);
        logActivity('tab_switch', { count: tabSwitchCount + 1 });
      }
    };

    const handleFocusLoss = () => {
      setFocusLost(prev => prev + 1);
      logActivity('focus_lost', { count: focusLost + 1 });
    };

    const handleCopy = (e) => {
      setCopyAttempts(prev => prev + 1);
      logActivity('copy_attempt', { count: copyAttempts + 1 });
      if (test?.antiCheat?.restrictCopyPaste) {
        e.preventDefault();
        alert('Copy operation is not allowed during the test');
      }
    };

    const handlePaste = (e) => {
      setPasteAttempts(prev => prev + 1);
      logActivity('paste_attempt', { count: pasteAttempts + 1 });
      if (test?.antiCheat?.restrictCopyPaste) {
        e.preventDefault();
        alert('Paste operation is not allowed during the test');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleFocusLoss);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleFocusLoss);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
    };
  }, [test, tabSwitchCount, focusLost, copyAttempts, pasteAttempts]);

  // Auto-save effect
  useEffect(() => {
    if (code && sessionToken) {
      const autoSaveTimer = setTimeout(() => {
        saveProgress();
      }, 2000); // Auto-save every 2 seconds
      
      return () => clearTimeout(autoSaveTimer);
    }
  }, [code, sessionToken]);

  const startTest = async () => {
    try {
      setLoading(true);
      const response = await fetchAPI(`/api/tests-v2/${testId}/start`, 'POST', {}, token);
      
      setTest(response.test);
      setSessionToken(response.sessionToken);
      setTimeRemaining(response.timeRemaining);
      setCurrentQuestionIndex(response.currentQuestion || 0);
      
      // Initialize anti-cheat monitoring
      if (response.test.antiCheat) {
        antiCheatService.initialize(response.test.antiCheat);
        
        // Set up violation callbacks
        antiCheatService.onViolation((violation) => {
          console.warn('Anti-cheat violation:', violation);
          // Update local state for display
          if (violation.type === 'tab_switch') {
            setTabSwitchCount(prev => prev + 1);
          } else if (violation.type === 'focus_loss') {
            setFocusLost(prev => prev + 1);
          } else if (violation.type === 'copy_attempt') {
            setCopyAttempts(prev => prev + 1);
          } else if (violation.type === 'paste_attempt') {
            setPasteAttempts(prev => prev + 1);
          }
        });
      }
      
      // Load draft answers if any
      if (response.draftAnswers && response.draftAnswers[response.test.questions[0]._id]) {
        const draft = response.draftAnswers[response.test.questions[0]._id];
        setSelectedLanguage(draft.language);
        setCode(draft.code);
      } else {
        // Load starter code
        loadStarterCode(response.test.questions[0]);
      }
      
    } catch (err) {
      setError(err.message || 'Failed to start test');
    } finally {
      setLoading(false);
    }
  };

  const loadStarterCode = (question) => {
    if (question.starterCode && question.starterCode[selectedLanguage]) {
      setCode(question.starterCode[selectedLanguage]);
    } else {
      // Default starter code templates
      const templates = {
        javascript: `function solution() {
    // Write your code here
    
}

// Test your solution
console.log(solution());`,
        python: `def solution():
    # Write your code here
    pass

# Test your solution
print(solution())`,
        java: `public class Solution {
    public static void main(String[] args) {
        // Write your code here
        
    }
}`,
        cpp: `#include <iostream>
using namespace std;

int main() {
    // Write your code here
    
    return 0;
}`
      };
      
      setCode(templates[selectedLanguage] || '// Write your code here');
    }
  };

  const handleLanguageChange = (language) => {
    setSelectedLanguage(language);
    const currentQuestion = test.questions[currentQuestionIndex];
    loadStarterCode(currentQuestion);
  };

  const runCode = async () => {
    if (!code.trim()) {
      alert('Please write some code before running');
      return;
    }

    setIsRunning(true);
    setExecutionResult(null);

    try {
      const currentQuestion = test.questions[currentQuestionIndex];
      const visibleTestCases = currentQuestion.testCases || [];

      const response = await fetchAPI('/api/tests-v2/exec', 'POST', {
        language: selectedLanguage,
        code,
        testCases: visibleTestCases,
        sessionToken,
        questionId: currentQuestion._id
      });

      setExecutionResult(response);
      setShowResults(true);
      logActivity('code_run', {
        language: selectedLanguage,
        success: response.success,
        score: response.score
      });

    } catch (err) {
      setExecutionResult({
        success: false,
        error: err.message
      });
      setShowResults(true);
    } finally {
      setIsRunning(false);
    }
  };

  const submitCode = async () => {
    if (!code.trim()) {
      alert('Please write some code before submitting');
      return;
    }

    const confirmSubmit = window.confirm(
      'Are you sure you want to submit this solution? You cannot change it after submission.'
    );

    if (!confirmSubmit) return;

    setIsSubmitting(true);

    try {
      const currentQuestion = test.questions[currentQuestionIndex];
      
      const response = await fetchAPI('/api/tests-v2/submit-code', 'POST', {
        sessionToken,
        questionId: currentQuestion._id,
        language: selectedLanguage,
        code
      });

      alert(`Code submitted successfully! Score: ${response.result.score}/${response.result.maxPoints}`);
      
      // Move to next question or finish test
      if (currentQuestionIndex < test.questions.length - 1) {
        nextQuestion();
      } else {
        finishTest();
      }

    } catch (err) {
      alert(`Submission failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < test.questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      setActiveTab('problem');
      setShowResults(false);
      setExecutionResult(null);
      
      // Load next question's code
      const nextQuestion = test.questions[nextIndex];
      loadStarterCode(nextQuestion);
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      const prevIndex = currentQuestionIndex - 1;
      setCurrentQuestionIndex(prevIndex);
      setActiveTab('problem');
      setShowResults(false);
      setExecutionResult(null);
      
      // Load previous question's code
      const prevQuestion = test.questions[prevIndex];
      loadStarterCode(prevQuestion);
    }
  };

  const saveProgress = async () => {
    if (!sessionToken || !code) return;

    try {
      // This would typically be an auto-save endpoint
      // For now, we'll use the run code endpoint without execution
      logActivity('answer_changed', {
        questionId: test.questions[currentQuestionIndex]._id,
        language: selectedLanguage,
        codeLength: code.length
      });
    } catch (err) {
      console.error('Auto-save failed:', err);
    }
  };

  const logActivity = async (type, data) => {
    // Activity logging would be handled by the session management
    console.log('Activity logged:', type, data);
  };

  const handleAutoSubmit = async () => {
    alert('Time is up! Your test will be automatically submitted.');
    finishTest();
  };

  const finishTest = async () => {
    const confirmSubmit = window.confirm(
      'Are you sure you want to submit your test? This action cannot be undone.'
    );

    if (!confirmSubmit) return;

    try {
      setIsSubmitting(true);
      
      // Collect all answers
      const finalAnswers = {};
      test.questions.forEach((question, index) => {
        if (index === currentQuestionIndex) {
          // Current question
          finalAnswers[question._id] = {
            language: selectedLanguage,
            code: code,
            timeSpent: 0 // This would be tracked properly in a real implementation
          };
        }
        // Other questions would be loaded from session storage or state
      });

      // Get anti-cheat report
      const antiCheatReport = antiCheatService.exportReport();

      // Submit test
      const response = await fetchAPI('/api/tests-v2/submit', 'POST', {
        sessionToken,
        finalAnswers,
        antiCheatReport
      }, token);

      // Stop anti-cheat monitoring
      antiCheatService.stop();

      // Show results or redirect
      alert(`Test submitted successfully! Score: ${response.result.score}/${response.result.maxScore} (${response.result.percentage}%)`);
      navigate('/candidate/dashboard');

    } catch (error) {
      alert(`Submission failed: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Loading test...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="text-red-500 text-xl mb-4">⚠️ Error</div>
          <p className="mb-4">{error}</p>
          <button
            onClick={() => navigate('/candidate/dashboard')}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!test) return null;

  const currentQuestion = test.questions[currentQuestionIndex];

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-6">
          <h1 className="text-xl font-semibold">{test.title}</h1>
          <div className="text-sm text-gray-300">
            Question {currentQuestionIndex + 1} of {test.questions.length}
          </div>
        </div>
        
        <div className="flex items-center space-x-6">
          <div className={`text-lg font-mono ${timeRemaining < 300 ? 'text-red-400' : 'text-green-400'}`}>
            ⏱️ {formatTime(timeRemaining)}
          </div>
          
          {test.antiCheat?.detectTabSwitch && tabSwitchCount > 0 && (
            <div className="text-yellow-400 text-sm">
              ⚠️ Tab switches: {tabSwitchCount}
            </div>
          )}
          
          <button
            onClick={finishTest}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            End Test
          </button>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Left Panel - Problem Description */}
        <div className="w-1/2 bg-gray-800 border-r border-gray-700 flex flex-col">
          {/* Tabs */}
          <div className="flex border-b border-gray-700">
            <button
              onClick={() => setActiveTab('problem')}
              className={`px-4 py-2 text-sm font-medium ${
                activeTab === 'problem'
                  ? 'bg-gray-700 text-white border-b-2 border-blue-500'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              Problem
            </button>
            <button
              onClick={() => setActiveTab('results')}
              className={`px-4 py-2 text-sm font-medium ${
                activeTab === 'results'
                  ? 'bg-gray-700 text-white border-b-2 border-blue-500'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              Results {executionResult && '●'}
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto p-6">
            {activeTab === 'problem' && (
              <div>
                <h2 className="text-2xl font-bold mb-4">{currentQuestion.title}</h2>
                <div className="flex items-center space-x-4 mb-6">
                  <span className={`px-2 py-1 rounded text-xs ${
                    currentQuestion.difficulty === 'easy' ? 'bg-green-600' :
                    currentQuestion.difficulty === 'medium' ? 'bg-yellow-600' :
                    'bg-red-600'
                  }`}>
                    {currentQuestion.difficulty?.toUpperCase()}
                  </span>
                  <span className="text-gray-400">{currentQuestion.points} points</span>
                  <span className="text-gray-400">{Math.floor(currentQuestion.timeLimitSeconds / 60)} min</span>
                </div>
                
                <div className="prose prose-invert max-w-none">
                  <div className="whitespace-pre-line text-gray-200 leading-relaxed">
                    {currentQuestion.description}
                  </div>
                </div>

                {/* Sample Test Cases */}
                {currentQuestion.testCases && currentQuestion.testCases.length > 0 && (
                  <div className="mt-8">
                    <h3 className="text-lg font-semibold mb-4">Sample Test Cases</h3>
                    {currentQuestion.testCases.map((testCase, index) => (
                      <div key={index} className="mb-4 p-4 bg-gray-700 rounded">
                        <div className="mb-2">
                          <strong>Input:</strong>
                          <pre className="mt-1 p-2 bg-gray-800 rounded text-sm overflow-x-auto">
                            {testCase.input}
                          </pre>
                        </div>
                        <div>
                          <strong>Expected Output:</strong>
                          <pre className="mt-1 p-2 bg-gray-800 rounded text-sm overflow-x-auto">
                            {testCase.expectedOutput}
                          </pre>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'results' && (
              <div>
                <h2 className="text-xl font-bold mb-4">Execution Results</h2>
                {executionResult ? (
                  <div>
                    {executionResult.success ? (
                      <div>
                        <div className="mb-4 p-4 bg-green-900 border border-green-700 rounded">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-green-400 font-semibold">✓ Execution Successful</span>
                            <span className="text-sm">Score: {executionResult.score}/100</span>
                          </div>
                          <div className="text-sm text-gray-300">
                            Passed: {executionResult.stats.passed}/{executionResult.stats.totalTests} test cases
                          </div>
                        </div>

                        {/* Test Case Results */}
                        <div className="space-y-3">
                          {executionResult.executionResult.results.map((result, index) => (
                            <div key={index} className={`p-3 rounded border ${
                              result.passed ? 'bg-green-900 border-green-700' : 'bg-red-900 border-red-700'
                            }`}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium">
                                  {result.passed ? '✓' : '✗'} Test Case {index + 1}
                                </span>
                                <span className="text-sm">{result.executionTime}ms</span>
                              </div>
                              
                              {!result.passed && (
                                <div className="text-sm space-y-1">
                                  <div><strong>Input:</strong> {result.input}</div>
                                  <div><strong>Expected:</strong> {result.expectedOutput}</div>
                                  <div><strong>Got:</strong> {result.actualOutput}</div>
                                  {result.error && <div><strong>Error:</strong> {result.error}</div>}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-red-900 border border-red-700 rounded">
                        <div className="text-red-400 font-semibold mb-2">✗ Execution Failed</div>
                        <div className="text-sm">{executionResult.error || executionResult.message}</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-gray-400">
                    Run your code to see results here.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Code Editor */}
        <div className="w-1/2 flex flex-col">
          {/* Editor Header */}
          <div className="bg-gray-800 border-b border-gray-700 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <select
                value={selectedLanguage}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="bg-gray-700 text-white px-3 py-1 rounded border border-gray-600"
              >
                {currentQuestion.allowedLanguages?.map(lang => (
                  <option key={lang} value={lang}>
                    {lang.charAt(0).toUpperCase() + lang.slice(1)}
                  </option>
                ))}
              </select>
              
              <div className="text-sm text-gray-400">
                Auto-save enabled
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={runCode}
                disabled={isRunning}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {isRunning ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Running...</span>
                  </>
                ) : (
                  <>
                    <span>▶</span>
                    <span>Run</span>
                  </>
                )}
              </button>
              
              <button
                onClick={submitCode}
                disabled={isSubmitting}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1">
            <Editor
              height="100%"
              language={selectedLanguage === 'cpp' ? 'cpp' : selectedLanguage}
              value={code}
              onChange={(value) => setCode(value || '')}
              onMount={(editor) => {
                editorRef.current = editor;
              }}
              theme="vs-dark"
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 2,
                insertSpaces: true,
                wordWrap: 'on',
                lineNumbers: 'on',
                glyphMargin: false,
                folding: true,
                lineDecorationsWidth: 0,
                lineNumbersMinChars: 3,
                renderLineHighlight: 'line',
                selectOnLineNumbers: true,
                roundedSelection: false,
                readOnly: false,
                cursorStyle: 'line',
                automaticLayout: true,
              }}
            />
          </div>

          {/* Navigation Footer */}
          <div className="bg-gray-800 border-t border-gray-700 px-4 py-3 flex items-center justify-between">
            <button
              onClick={previousQuestion}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ← Previous
            </button>
            
            <div className="text-sm text-gray-400">
              Question {currentQuestionIndex + 1} of {test.questions.length}
            </div>
            
            <button
              onClick={nextQuestion}
              disabled={currentQuestionIndex === test.questions.length - 1}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodingInterface;
