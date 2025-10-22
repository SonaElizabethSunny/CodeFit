import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';

const TestTaking = () => {
  const { testId } = useParams();
  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [testStarted, setTestStarted] = useState(false);
  
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTest();
  }, [testId]);

  useEffect(() => {
    let timer;
    if (testStarted && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [testStarted, timeLeft]);

  const fetchTest = async () => {
    try {
      const response = await fetchAPI(`/api/tests/${testId}`, 'GET', null, token);

      if (!response?.success) {
        throw new Error(response?.message || 'Failed to load test');
      }

      const testData = response.data;
      setTest(testData);

      const initialAnswers = Array.isArray(testData.questions)
        ? testData.questions.map(() => '')
        : [];

      setAnswers(initialAnswers);

      const initialTime = testData.timeRemaining != null
        ? Math.max(0, Math.floor(testData.timeRemaining / 1000))
        : (testData.totalTimeMinutes || 0) * 60;

      setTimeLeft(initialTime);
    } catch (err) {
      setError(err.message || 'Failed to load test');
    } finally {
      setLoading(false);
    }
  };

  const startTest = async () => {
    if (!test?.canStart) {
      setError('Test has not started yet. Please wait until the scheduled time.');
      return;
    }

    if (!Array.isArray(test.questions) || test.questions.length === 0) {
      setError('No questions available for this test. Please contact support.');
      return;
    }

    // Ensure timer starts with remaining duration when the candidate begins
    const runtime = test.timeRemaining != null
      ? Math.max(0, Math.floor(test.timeRemaining / 1000))
      : (test.totalTimeMinutes || 0) * 60;
    setTimeLeft(runtime);

    setTestStarted(true);
  };

  const handleAnswerChange = (questionIndex, answer) => {
    const newAnswers = [...answers];
    newAnswers[questionIndex] = answer;
    setAnswers(newAnswers);
  };

  const nextQuestion = () => {
    if (currentQuestion < test.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const prevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const goToQuestion = (index) => {
    setCurrentQuestion(index);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    
    setSubmitting(true);
    try {
      await fetchAPI(`/api/tests/${testId}/submit`, 'POST', { answers }, token);
      navigate('/dashboard', { 
        state: { message: 'Test submitted successfully! Results will be available soon.' }
      });
    } catch (err) {
      setError(err.message || 'Failed to submit test');
      setSubmitting(false);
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
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading test...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">⚠️ Error</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!testStarted) {
    if (!test) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Preparing test...</p>
          </div>
        </div>
      );
    }

    const questionCount = Array.isArray(test.questions) ? test.questions.length : 0;
    const durationMinutes = test.totalTimeMinutes || Math.ceil(timeLeft / 60);
    const timeUntilStart = test.timeUntilStart != null
      ? Math.max(0, Math.ceil(test.timeUntilStart / 60000))
      : null;

    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="max-w-2xl mx-auto p-8">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="text-6xl mb-6">📝</div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{test.title}</h1>
            <p className="text-gray-600 mb-6">{test.description}</p>
            
            <div className="bg-gray-50 rounded-lg p-6 mb-8">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <div className="text-2xl font-bold text-indigo-600">{questionCount}</div>
                  <div className="text-sm text-gray-600">Questions</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">{durationMinutes}</div>
                  <div className="text-sm text-gray-600">Minutes</div>
                </div>
              </div>
            </div>

            {!test.canStart && (
              <div className="text-left bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-blue-800 mb-2">This test has not started yet</h3>
                <p className="text-sm text-blue-700">
                  {test.message || 'Please return once the scheduled start time is reached.'}
                </p>
                {timeUntilStart !== null && (
                  <p className="text-sm text-blue-600 mt-2">Starts in approximately {timeUntilStart} minute(s).</p>
                )}
              </div>
            )}

            <div className="text-left bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8">
              <h3 className="font-semibold text-yellow-800 mb-2">Instructions:</h3>
              <ul className="text-sm text-yellow-700 space-y-1">
                <li>• Read each question carefully before answering</li>
                <li>• You can navigate between questions using the question panel</li>
                <li>• The test will auto-submit when time runs out</li>
                <li>• Make sure you have a stable internet connection</li>
                <li>• Once started, you cannot pause the test</li>
              </ul>
            </div>

            <button
              onClick={startTest}
              disabled={!test.canStart}
              className="w-full px-8 py-4 bg-indigo-600 text-white text-lg font-semibold rounded-lg hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Start Test
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = test.questions[currentQuestion];
  const progress = ((currentQuestion + 1) / test.questions.length) * 100;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{test.title}</h1>
            <div className="text-sm text-gray-600">
              Question {currentQuestion + 1} of {test.questions.length}
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            {/* Timer */}
            <div className={`px-4 py-2 rounded-lg font-mono text-lg ${
              timeLeft < 300 ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
            }`}>
              ⏱️ {formatTime(timeLeft)}
            </div>
            
            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Test'}
            </button>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="max-w-6xl mx-auto mt-4">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-4 gap-6">
          {/* Question Panel */}
          <div className="col-span-1">
            <div className="bg-white rounded-lg shadow p-4 sticky top-6">
              <h3 className="font-semibold text-gray-900 mb-4">Questions</h3>
              <div className="grid grid-cols-5 gap-2">
                {test.questions.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => goToQuestion(index)}
                    className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                      index === currentQuestion
                        ? 'bg-indigo-600 text-white'
                        : answers[index]
                        ? 'bg-green-100 text-green-800 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
              
              <div className="mt-4 text-sm text-gray-600">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-green-100 rounded"></div>
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-indigo-600 rounded"></div>
                  <span>Current</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-gray-100 rounded"></div>
                  <span>Not answered</span>
                </div>
              </div>
            </div>
          </div>

          {/* Question Content */}
          <div className="col-span-3">
            <div className="bg-white rounded-lg shadow p-8">
              <div className="mb-6">
                <div className="mb-2">
                  <span className="text-sm font-medium text-indigo-600">
                    {currentQ.type?.toUpperCase() || 'QUESTION'} • {currentQ.points || 0} points
                  </span>
                </div>

                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  {currentQ.title}
                </h2>

                {currentQ.description && (
                  <p className="text-gray-700 mb-6 whitespace-pre-wrap">{currentQ.description}</p>
                )}

                {currentQ.allowedLanguages && currentQ.allowedLanguages.length > 0 && (
                  <div className="mb-4 text-sm text-gray-600">
                    Allowed languages: {currentQ.allowedLanguages.join(', ')}
                  </div>
                )}

                {/* Answer Input */}
                {Array.isArray(currentQ.choices) && currentQ.choices.length > 0 ? (
                  <div className="space-y-3">
                    {currentQ.choices.map((choice, index) => (
                      <label
                        key={index}
                        className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name={`question-${currentQuestion}`}
                          value={choice}
                          checked={answers[currentQuestion] === choice}
                          onChange={(e) => handleAnswerChange(currentQuestion, e.target.value)}
                          className="mr-3 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="text-gray-900">{choice}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    value={answers[currentQuestion] || ''}
                    onChange={(e) => handleAnswerChange(currentQuestion, e.target.value)}
                    rows={currentQ.type === 'coding' ? 12 : 6}
                    className={`w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                      currentQ.type === 'coding' ? 'font-mono text-sm' : ''
                    }`}
                    placeholder={
                      currentQ.type === 'coding'
                        ? 'Write your code solution here...'
                        : 'Type your answer here...'
                    }
                  />
                )}
              </div>

              {/* Navigation */}
              <div className="flex justify-between pt-6 border-t border-gray-200">
                <button
                  onClick={prevQuestion}
                  disabled={currentQuestion === 0}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                <button
                  onClick={nextQuestion}
                  disabled={currentQuestion === test.questions.length - 1}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestTaking;
