import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';
import Navbar from './Navbar';

const ScheduledTestCreate = () => {
  const [testData, setTestData] = useState({
    title: '',
    description: '',
    type: 'aptitude',
    totalTimeMinutes: 60,
    startDateTime: '',
    endDateTime: '',
    visibility: 'public',
    questions: []
  });

  const [currentQuestion, setCurrentQuestion] = useState({
    title: '',
    description: '',
    choices: ['', '', '', ''],
    correctAnswer: '',
    points: 1,
    type: 'mcq'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  // Get current date-time for minimum start time
  const getCurrentDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30); // Minimum 30 minutes from now
    return now.toISOString().slice(0, 16); // Format for datetime-local input
  };

  const handleTestDataChange = (e) => {
    const { name, value } = e.target;
    setTestData(prev => ({ ...prev, [name]: value }));
  };

  const handleQuestionChange = (e) => {
    const { name, value } = e.target;
    setCurrentQuestion(prev => ({ ...prev, [name]: value }));
  };

  const handleChoiceChange = (index, value) => {
    const newChoices = [...currentQuestion.choices];
    newChoices[index] = value;
    setCurrentQuestion(prev => ({ ...prev, choices: newChoices }));
  };

  const addQuestion = () => {
    if (!currentQuestion.title.trim() || !currentQuestion.description.trim()) {
      setError('Please enter question title and description');
      return;
    }

    if (currentQuestion.type === 'mcq') {
      if (currentQuestion.choices.some(choice => !choice.trim())) {
        setError('Please fill all answer choices');
        return;
      }
      if (!currentQuestion.correctAnswer) {
        setError('Please select the correct answer');
        return;
      }
    }

    setTestData(prev => ({
      ...prev,
      questions: [...prev.questions, { ...currentQuestion }]
    }));

    // Reset current question
    setCurrentQuestion({
      title: '',
      description: '',
      choices: ['', '', '', ''],
      correctAnswer: '',
      points: 1,
      type: 'mcq'
    });

    setError('');
  };

  const removeQuestion = (index) => {
    setTestData(prev => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index)
    }));
  };

  const calculateEndDateTime = () => {
    if (testData.startDateTime && testData.totalTimeMinutes) {
      const start = new Date(testData.startDateTime);
      const end = new Date(start.getTime() + (testData.totalTimeMinutes * 60 * 1000));
      return end.toISOString().slice(0, 16);
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (testData.questions.length === 0) {
      setError('Please add at least one question');
      return;
    }

    if (!testData.title || !testData.description || !testData.startDateTime) {
      setError('Please fill in all required fields');
      return;
    }

    // Validate start time is in the future
    const startTime = new Date(testData.startDateTime);
    const now = new Date();
    if (startTime <= now) {
      setError('Start time must be in the future');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const submissionData = {
        ...testData,
        endDateTime: testData.endDateTime || calculateEndDateTime()
      };

      console.log('Creating scheduled test:', submissionData);
      
      const response = await fetchAPI('/api/tests', 'POST', submissionData, token);
      
      setSuccess('Scheduled test created successfully!');
      setTimeout(() => {
        navigate('/recruiter/dashboard');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Failed to create test');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Navbar />
      <div className="py-8">
        <div className="max-w-4xl mx-auto px-6">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Scheduled Aptitude Test</h1>
              <p className="text-gray-600">Design a comprehensive test with scheduled start and end times</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Test Basic Information */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Test Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Test Title *
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={testData.title}
                      onChange={handleTestDataChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="e.g., Logical Reasoning Assessment"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Test Type
                    </label>
                    <select
                      name="type"
                      value={testData.type}
                      onChange={handleTestDataChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="aptitude">Aptitude</option>
                      <option value="technical">Technical</option>
                      <option value="mixed">Mixed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Duration (minutes) *
                    </label>
                    <input
                      type="number"
                      name="totalTimeMinutes"
                      value={testData.totalTimeMinutes}
                      onChange={handleTestDataChange}
                      min="15"
                      max="180"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Date & Time *
                    </label>
                    <input
                      type="datetime-local"
                      name="startDateTime"
                      value={testData.startDateTime}
                      onChange={handleTestDataChange}
                      min={getCurrentDateTime()}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      End Date & Time
                      <span className="text-xs text-gray-500 ml-2">(Auto-calculated if empty)</span>
                    </label>
                    <input
                      type="datetime-local"
                      name="endDateTime"
                      value={testData.endDateTime || calculateEndDateTime()}
                      onChange={handleTestDataChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Test Description *
                    </label>
                    <textarea
                      name="description"
                      value={testData.description}
                      onChange={handleTestDataChange}
                      rows="4"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Describe what this test evaluates..."
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Add Question Section */}
              <div className="bg-blue-50 rounded-xl p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Add Question</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Question Title</label>
                    <input
                      type="text"
                      name="title"
                      value={currentQuestion.title}
                      onChange={handleQuestionChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., Logical Reasoning Question 1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Question Description</label>
                    <textarea
                      name="description"
                      value={currentQuestion.description}
                      onChange={handleQuestionChange}
                      rows="3"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter the full question text here..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Question Type</label>
                      <select
                        name="type"
                        value={currentQuestion.type}
                        onChange={handleQuestionChange}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="mcq">Multiple Choice</option>
                        <option value="descriptive">Descriptive</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Points</label>
                      <input
                        type="number"
                        name="points"
                        value={currentQuestion.points}
                        onChange={handleQuestionChange}
                        min="1"
                        max="10"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {currentQuestion.type === 'mcq' && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {currentQuestion.choices.map((choice, index) => (
                          <div key={index}>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Option {String.fromCharCode(65 + index)}
                            </label>
                            <input
                              type="text"
                              value={choice}
                              onChange={(e) => handleChoiceChange(index, e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              placeholder={`Enter option ${String.fromCharCode(65 + index)}`}
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Correct Answer</label>
                        <select
                          name="correctAnswer"
                          value={currentQuestion.correctAnswer}
                          onChange={handleQuestionChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">Select correct answer</option>
                          <option value="A">Option A</option>
                          <option value="B">Option B</option>
                          <option value="C">Option C</option>
                          <option value="D">Option D</option>
                        </select>
                      </div>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={addQuestion}
                    className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    Add Question
                  </button>
                </div>
              </div>

              {/* Questions List */}
              {testData.questions.length > 0 && (
                <div className="bg-green-50 rounded-xl p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">
                    Questions Added ({testData.questions.length})
                  </h2>
                  <div className="space-y-4">
                    {testData.questions.map((question, index) => (
                      <div key={index} className="bg-white p-4 rounded-lg border border-green-200">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-medium text-gray-900">
                            {index + 1}. {question.title}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeQuestion(index)}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            Remove
                          </button>
                        </div>
                        <p className="text-gray-600 text-sm mb-2">{question.description}</p>
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span>Type: {question.type.toUpperCase()}</span>
                          <span>Points: {question.points}</span>
                          {question.type === 'mcq' && (
                            <span>Correct: {question.correctAnswer}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/recruiter/dashboard')}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || testData.questions.length === 0}
                  className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Creating Test...' : 'Create Scheduled Test'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScheduledTestCreate;
