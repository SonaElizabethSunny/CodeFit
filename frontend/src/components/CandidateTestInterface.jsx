import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import fetchAPI from '../utils/fetchAPI';

// Monaco Editor component (simplified version)
const CodeEditor = ({ language, code, onChange, theme = 'vs-dark' }) => {
  const editorRef = useRef(null);
  
  useEffect(() => {
    // Simple textarea fallback if Monaco is not available
    // In production, you would use @monaco-editor/react
    const textarea = editorRef.current;
    if (textarea) {
      textarea.style.fontFamily = 'Monaco, Menlo, "Ubuntu Mono", monospace';
      textarea.style.fontSize = '14px';
      textarea.style.lineHeight = '1.5';
    }
  }, []);

  return (
    <div className="border border-gray-300 rounded-md overflow-hidden">
      <div className="bg-gray-800 text-white px-4 py-2 text-sm flex justify-between items-center">
        <span>Code Editor - {language}</span>
        <span className="text-gray-400">Press Ctrl+Enter to run</span>
      </div>
      <textarea
        ref={editorRef}
        value={code}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-96 p-4 bg-gray-900 text-green-400 font-mono text-sm resize-none focus:outline-none"
        placeholder={`Write your ${language} code here...`}
        spellCheck={false}
      />
    </div>
  );
};

const CandidateTestInterface = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  
  const [test, setTest] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [activeTab, setActiveTab] = useState('aptitude');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Aptitude responses
  const [responses, setResponses] = useState({});
  
  // Coding responses
  const [codeSubmissions, setCodeSubmissions] = useState({});
  const [codeOutput, setCodeOutput] = useState('');
  const [runningCode, setRunningCode] = useState(false);

  // Timer
  const timerRef = useRef(null);

  useEffect(() => {
    startTest();
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [testId]);

  // Start test and get test data
  const startTest = async () => {
    try {
      const response = await fetchAPI(`/api/tests/${testId}`);

      if (response.success) {
        setTest(response.data);

        // Check if test can be started
        if (!response.data.canStart) {
          toast.error(response.data.message || 'Test cannot be started at this time');
          navigate('/candidate/dashboard');
          return;
        }

        // Initialize responses
        const initialResponses = {};
        const initialCodeSubmissions = {};

        // Handle both aptitude questions and coding questions from the questions array
        response.data.questions.forEach(q => {
          if (q.type === 'coding') {
            // This is a coding question
            initialCodeSubmissions[q._id] = {
              language: q.allowedLanguages?.[0] || 'javascript',
              code: q.starterCode?.[q.allowedLanguages?.[0] || 'javascript'] || getStarterCode(q.allowedLanguages?.[0] || 'javascript')
            };
          } else {
            // This is an aptitude question
            initialResponses[q._id] = '';
          }
        });

        setResponses(initialResponses);
        setCodeSubmissions(initialCodeSubmissions);

        // Calculate time remaining
        const startTime = new Date(response.data.startDateTime);
        const endTime = new Date(response.data.endDateTime);
        const remaining = Math.max(0, Math.floor((endTime - new Date()) / 1000));
        setTimeRemaining(remaining);

        // Start timer
        startTimer();

        toast.success('Test started successfully');
      } else {
        toast.error(response.message || 'Failed to start test');
        navigate('/candidate/dashboard');
      }
    } catch (error) {
      console.error('Start test error:', error);
      toast.error('Failed to start test');
      navigate('/candidate/dashboard');
    } finally {
      setLoading(false);
    }
  };

  // Load auto-saved data
  const loadAutoSavedData = (autoSaveData) => {
    if (autoSaveData.responses) {
      const savedResponses = {};
      autoSaveData.responses.forEach(r => {
        savedResponses[r.questionId] = r.answer;
      });
      setResponses(prev => ({ ...prev, ...savedResponses }));
    }
    
    if (autoSaveData.codeSubmissions) {
      const savedCodeSubmissions = {};
      autoSaveData.codeSubmissions.forEach(cs => {
        savedCodeSubmissions[cs.questionId] = {
          language: cs.language,
          code: cs.code
        };
      });
      setCodeSubmissions(prev => ({ ...prev, ...savedCodeSubmissions }));
    }
  };

  // Start timer
  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          submitTest(true); // Auto-submit when time runs out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Format time
  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Get starter code for language
  const getStarterCode = (language) => {
    const starterCodes = {
      javascript: '// Write your JavaScript code here\nfunction solve() {\n    // Your solution\n    return result;\n}',
      python: '# Write your Python code here\ndef solve():\n    # Your solution\n    return result',
      java: '// Write your Java code here\npublic class Solution {\n    public static void main(String[] args) {\n        // Your solution\n    }\n}',
      cpp: '// Write your C++ code here\n#include <iostream>\nusing namespace std;\n\nint main() {\n    // Your solution\n    return 0;\n}',
      c: '// Write your C code here\n#include <stdio.h>\n\nint main() {\n    // Your solution\n    return 0;\n}'
    };
    return starterCodes[language] || '// Write your code here';
  };

  // Handle aptitude response change
  const handleResponseChange = (questionId, answer) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  // Handle code change
  const handleCodeChange = (questionId, code) => {
    setCodeSubmissions(prev => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        code
      }
    }));
  };

  // Handle language change
  const handleLanguageChange = (questionId, language) => {
    setCodeSubmissions(prev => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        language,
        code: getStarterCode(language)
      }
    }));
  };

  // Run code
  const runCode = async (questionId) => {
    const codeData = codeSubmissions[questionId];
    if (!codeData || !codeData.code.trim()) {
      toast.error('Please write some code first');
      return;
    }

    setRunningCode(true);
    setCodeOutput('Running code...');

    try {
      const response = await fetchAPI('/api/code/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          code: codeData.code,
          language: codeData.language,
          input: '', // You can add input handling here
          testId: test._id,
          questionId
        })
      });

      if (response.success) {
        setCodeOutput(response.result.output || response.result.error || 'No output');
      } else {
        setCodeOutput('Error: ' + (response.message || 'Code execution failed'));
      }
    } catch (error) {
      console.error('Run code error:', error);
      setCodeOutput('Error: Failed to run code');
    } finally {
      setRunningCode(false);
    }
  };

  // Submit code for a question (for aptitude tests, this is handled during final submission)
  const submitCodeQuestion = async (questionId) => {
    toast.info('Code will be evaluated when you submit the entire test');
  };

  // Submit entire test
  const submitTest = async (autoSubmit = false) => {
    if (!autoSubmit) {
      const confirmed = window.confirm('Are you sure you want to submit the test? This action cannot be undone.');
      if (!confirmed) return;
    }

    try {
      // Prepare responses - aptitude tests use simple array format
      const answers = test.questions.map(q => {
        if (q.type === 'coding') {
          const codeData = codeSubmissions[q._id];
          return codeData ? codeData.code : '';
        } else {
          return responses[q._id] || '';
        }
      });

      const response = await fetchAPI(`/api/tests/${test._id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          answers: answers
        })
      });

      if (response.message) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }

        toast.success(autoSubmit ? 'Test auto-submitted due to time limit' : 'Test submitted successfully');
        
        // Delay redirect so user can see success message
        setTimeout(() => {
          navigate('/candidate/dashboard');
        }, 2000);
      } else {
        toast.error('Failed to submit test');
      }
    } catch (error) {
      console.error('Submit test error:', error);
      toast.error('Failed to submit test');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg">Loading test...</div>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg text-red-600">Test not found</div>
      </div>
    );
  }

  const aptitudeQuestions = test.questions.filter(q => q.type !== 'coding');
  const codingQuestions = test.questions.filter(q => q.type === 'coding');
  const currentAptitudeQuestion = aptitudeQuestions[currentQuestionIndex];
  const currentCodingQuestion = codingQuestions[0]; // For simplicity, showing first coding question

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">{test.title}</h1>
              <p className="text-gray-600">{test.description}</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-mono font-bold text-red-600">
                {formatTime(timeRemaining)}
              </div>
              <div className="text-sm text-gray-500">Time Remaining</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4">
          <nav className="flex space-x-8">
            {/* Show aptitude tab only if there are aptitude questions */}
            {test.questions.some(q => q.type !== 'coding') && (
              <button
                onClick={() => setActiveTab('aptitude')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'aptitude'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Aptitude Test ({test.questions.filter(q => q.type !== 'coding').length} questions)
              </button>
            )}
            {/* Show coding tab only if there are coding questions */}
            {test.questions.some(q => q.type === 'coding') && (
              <button
                onClick={() => setActiveTab('coding')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'coding'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Coding Test ({test.questions.filter(q => q.type === 'coding').length} questions)
              </button>
            )}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'aptitude' && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            {test.questions.filter(q => q.type !== 'coding').length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No aptitude questions in this test
              </div>
            ) : (
              <>
                {/* Question Navigation */}
                <div className="flex justify-between items-center mb-6">
                  <div className="flex space-x-2">
                    {aptitudeQuestions.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentQuestionIndex(index)}
                        className={`w-10 h-10 rounded-full text-sm font-medium ${
                          index === currentQuestionIndex
                            ? 'bg-blue-600 text-white'
                            : responses[aptitudeQuestions[index]._id]
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {index + 1}
                      </button>
                    ))}
                  </div>
                  <div className="text-sm text-gray-500">
                    Question {currentQuestionIndex + 1} of {aptitudeQuestions.length}
                  </div>
                </div>

                {/* Current Question */}
                {currentAptitudeQuestion && (
                  <div>
                    <div className="mb-4">
                      <h2 className="text-xl font-semibold mb-2">{currentAptitudeQuestion.title}</h2>
                      <div className="text-gray-700 whitespace-pre-wrap">{currentAptitudeQuestion.description}</div>
                      <div className="text-sm text-gray-500 mt-2">Marks: {currentAptitudeQuestion.marks}</div>
                    </div>

                    {(() => {
                      const questionType = (currentAptitudeQuestion.type || '').toLowerCase();
                      if (questionType === 'mcq') {
                        return (
                      <div className="space-y-3">
                        {(currentAptitudeQuestion.choices || []).map((choice, index) => {
                          const optionLetter = String.fromCharCode(65 + index); // A, B, C, D...
                          return (
                            <label
                              key={index}
                              className="flex items-start gap-4 p-3 border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition cursor-pointer"
                            >
                              <input
                                type="radio"
                                name={`question-${currentAptitudeQuestion._id}`}
                                value={optionLetter}
                                checked={responses[currentAptitudeQuestion._id] === optionLetter}
                                onChange={(e) => handleResponseChange(currentAptitudeQuestion._id, e.target.value)}
                                className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500"
                              />
                              <div className="flex flex-col text-gray-700">
                                <span className="font-semibold text-gray-900">{optionLetter}.</span>
                                <span className="whitespace-pre-line leading-relaxed">{choice}</span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                        );
                      }

                      if (questionType === 'descriptive' || questionType === 'short') {
                        return (
                      <div>
                        <textarea
                          value={responses[currentAptitudeQuestion._id] || ''}
                          onChange={(e) => handleResponseChange(currentAptitudeQuestion._id, e.target.value)}
                          className="w-full p-4 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          rows="6"
                          placeholder="Write your answer here..."
                        />
                      </div>
                        );
                      }

                      return null;
                    })()}

                    {/* Navigation */}
                    <div className="flex justify-between mt-6">
                      <button
                        onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                        disabled={currentQuestionIndex === 0}
                        className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setCurrentQuestionIndex(Math.min(aptitudeQuestions.length - 1, currentQuestionIndex + 1))}
                        disabled={currentQuestionIndex === aptitudeQuestions.length - 1}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'coding' && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            {test.questions.filter(q => q.type === 'coding').length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No coding questions in this test
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Problem Statement */}
                <div>
                  <h2 className="text-xl font-semibold mb-4">{currentCodingQuestion.title}</h2>
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-medium text-gray-800 mb-2">Problem Description</h3>
                      <div className="text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-md">
                        {currentCodingQuestion.description}
                      </div>
                    </div>

                    {currentCodingQuestion.constraints && (
                      <div>
                        <h3 className="font-medium text-gray-800 mb-2">Constraints</h3>
                        <div className="text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-md">
                          {currentCodingQuestion.constraints}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h3 className="font-medium text-gray-800 mb-2">Sample Input</h3>
                        <pre className="text-sm bg-gray-50 p-4 rounded-md overflow-x-auto">
                          {currentCodingQuestion.sampleInput}
                        </pre>
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-800 mb-2">Sample Output</h3>
                        <pre className="text-sm bg-gray-50 p-4 rounded-md overflow-x-auto">
                          {currentCodingQuestion.sampleOutput}
                        </pre>
                      </div>
                    </div>

                    <div className="text-sm text-gray-600">
                      <p>Points: {currentCodingQuestion.points}</p>
                      <p>Time Limit: {currentCodingQuestion.timeLimit} minutes</p>
                    </div>
                  </div>
                </div>

                {/* Code Editor */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-medium text-gray-800">Code Editor</h3>
                    <div className="flex items-center space-x-4">
                      <select
                        value={codeSubmissions[currentCodingQuestion._id]?.language || 'javascript'}
                        onChange={(e) => handleLanguageChange(currentCodingQuestion._id, e.target.value)}
                        className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                      >
                        {currentCodingQuestion.allowedLanguages.map(lang => (
                          <option key={lang} value={lang}>
                            {lang.charAt(0).toUpperCase() + lang.slice(1)}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => runCode(currentCodingQuestion._id)}
                        disabled={runningCode}
                        className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 text-sm"
                      >
                        {runningCode ? 'Running...' : 'Run Code'}
                      </button>
                      <button
                        onClick={() => submitCodeQuestion(currentCodingQuestion._id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                      >
                        Submit Code
                      </button>
                    </div>
                  </div>

                  <CodeEditor
                    language={codeSubmissions[currentCodingQuestion._id]?.language || 'javascript'}
                    code={codeSubmissions[currentCodingQuestion._id]?.code || ''}
                    onChange={(code) => handleCodeChange(currentCodingQuestion._id, code)}
                  />

                  {/* Output */}
                  <div className="mt-4">
                    <h4 className="font-medium text-gray-800 mb-2">Output</h4>
                    <pre className="bg-black text-green-400 p-4 rounded-md h-32 overflow-y-auto text-sm font-mono">
                      {codeOutput || 'Run your code to see output here...'}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Submit Test Button */}
        <div className="mt-8 text-center">
          <button
            onClick={() => submitTest()}
            className="px-8 py-3 bg-red-600 text-white rounded-md hover:bg-red-700 font-medium"
          >
            Submit Test
          </button>
        </div>
      </div>
    </div>
  );
};

export default CandidateTestInterface;
