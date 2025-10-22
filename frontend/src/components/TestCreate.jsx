import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';

const TestCreate = () => {
  const { testId } = useParams();
  const isEditing = Boolean(testId);
  const [testData, setTestData] = useState({
    title: '',
    description: '',
    type: 'aptitude',
    durationMinutes: 60,
    startDateTime: '',
    jobId: '',
    questions: []
  });
  const [currentQuestion, setCurrentQuestion] = useState({
    q: '',
    choices: ['', '', '', ''],
    correctAnswer: '',
    points: 1,
    type: 'mcq'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  const formatDateTimeLocal = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - offset * 60 * 1000);
    return localDate.toISOString().slice(0, 16);
  };

  // Fetch recruiter's jobs on component mount
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoadingJobs(true);
        const data = await fetchAPI('/api/jobs/recruiter/my-jobs', 'GET', null, token);
        setJobs(data || []);
      } catch (error) {
        console.error('Error fetching jobs:', error);
        setError('Failed to load jobs. Please refresh the page.');
      } finally {
        setLoadingJobs(false);
      }
    };

    if (token) {
      fetchJobs();
    }
  }, [token]);

  useEffect(() => {
    const fetchTestDetails = async () => {
      if (!isEditing || !token) return;
      setLoading(true);
      setError('');
      try {
        const response = await fetchAPI(`/api/tests/recruiter/${testId}`, 'GET', null, token);
        if (!response?.success) {
          throw new Error(response?.message || 'Failed to load test details');
        }

        const test = response.data;
        setTestData({
          title: test.title || '',
          description: test.description || '',
          type: test.type || 'aptitude',
          durationMinutes: test.totalTimeMinutes || 60,
          startDateTime: formatDateTimeLocal(test.startDateTime),
          jobId: test.jobId || '',
          questions: (test.questions || []).map((q) => ({
            q: q.title || q.description || '',
            choices: Array.isArray(q.choices) ? q.choices : ['', '', '', ''],
            correctAnswer: q.correctAnswer ?? '',
            points: q.points ?? 1,
            type: q.type || 'mcq'
          }))
        });
      } catch (err) {
        setError(err.message || 'Failed to load test details');
      } finally {
        setLoading(false);
      }
    };

    fetchTestDetails();
  }, [isEditing, testId, token]);

  const handleTestDataChange = (e) => {
    const { name, value } = e.target;
    setTestData(prev => ({ ...prev, [name]: value }));
  };

  const handleQuestionChange = (e) => {
    const { name, value } = e.target;
    setCurrentQuestion(prev => {
      const updated = { ...prev, [name]: value };
      // Reset choices when changing question type
      if (name === 'type') {
        if (value === 'mcq') {
          updated.choices = ['', '', '', ''];
          updated.correctAnswer = '';
        } else {
          updated.choices = [];
          updated.correctAnswer = '';
        }
      }
      return updated;
    });
  };

  const handleChoiceChange = (index, value) => {
    const newChoices = [...currentQuestion.choices];
    newChoices[index] = value;
    setCurrentQuestion(prev => ({ ...prev, choices: newChoices }));
  };

  const addQuestion = () => {
    if (!currentQuestion.q.trim()) {
      setError('Please enter a question');
      return;
    }

    if (currentQuestion.type === 'mcq') {
      const validChoices = currentQuestion.choices.filter(choice => choice.trim());
      if (validChoices.length < 2) {
        setError('Please provide at least 2 choices for MCQ');
        return;
      }
      if (!currentQuestion.correctAnswer.trim()) {
        setError('Please specify the correct answer');
        return;
      }
    }

    const newQuestion = {
      ...currentQuestion,
      choices: currentQuestion.type === 'mcq' ? currentQuestion.choices.filter(choice => choice.trim()) : []
    };

    setTestData(prev => ({
      ...prev,
      questions: [...prev.questions, newQuestion]
    }));

    // Reset current question
    setCurrentQuestion({
      q: '',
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    console.log('Form submitted with testData:', testData);
    
    // Temporarily allow empty questions for testing
    // if (testData.questions.length === 0) {
    //   setError('Please add at least one question');
    //   return;
    // }

    if (!testData.title || !testData.description) {
      setError('Please fill in all required fields');
      return;
    }

    if (!testData.jobId) {
      setError('Please select a job for this test');
      return;
    }

    // Backend requires startDateTime to schedule the test
    if (!testData.startDateTime) {
      setError('Please select a test start date and time');
      return;
    }

    // Validate start time is in the future to match backend validation
    const start = new Date(testData.startDateTime);
    if (isNaN(start.getTime()) || (!isEditing && start <= new Date())) {
      setError('Start time must be a valid future date/time');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Compute end time from start + duration to satisfy backend validation
      const startDate = new Date(testData.startDateTime);
      const durationMinutes = parseInt(testData.durationMinutes) || 60;
      const endDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);

      // Transform data to match backend schema
      const transformedData = {
        title: testData.title.trim(),
        description: testData.description.trim(),
        type: testData.type,
        jobId: testData.jobId,
        totalTimeMinutes: durationMinutes, // Fix field name and ensure it's a number
        startDateTime: testData.startDateTime,
        endDateTime: endDate.toISOString(),
        questions: testData.questions.map(q => ({
          title: q.q.trim(), // Use question text as title
          description: q.q.trim(), // Use question text as description
          type: q.type === 'mcq' ? 'mcq' : q.type,
          choices: q.choices,
          correctAnswer: q.correctAnswer,
          points: q.points
        }))
      };

      console.log('Original testData:', testData);
      console.log('Transformed data being sent:', transformedData);
      console.log('Duration field value:', testData.durationMinutes);
      console.log('Parsed duration:', parseInt(testData.durationMinutes));
      
      if (isEditing) {
        await fetchAPI(`/api/tests/${testId}`, 'PUT', transformedData, token);
        setSuccess('Test updated successfully!');
      } else {
        await fetchAPI('/api/tests', 'POST', transformedData, token);
        setSuccess('Test created successfully!');
      }
      setTimeout(() => {
        navigate('/recruiter/dashboard');
      }, 2000);
    } catch (err) {
      setError(err.message || (isEditing ? 'Failed to update test' : 'Failed to create test'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-8">
      <div className="max-w-4xl mx-auto px-6">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{isEditing ? 'Edit Aptitude Test' : 'Create Aptitude Test'}</h1>
            <p className="text-gray-600">Design an aptitude assessment for candidates</p>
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
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Test Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={testData.title}
                    onChange={handleTestDataChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g., React Developer Assessment"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Job *
                  </label>
                  {loadingJobs ? (
                    <div className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50">
                      Loading jobs...
                    </div>
                  ) : (
                    <select
                      name="jobId"
                      value={testData.jobId}
                      onChange={handleTestDataChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      required
                    >
                      <option value="">Choose a job...</option>
                      {jobs.map(job => (
                        <option key={job._id} value={job._id}>
                          {job.title} - {job.company?.name || 'Unknown Company'}
                        </option>
                      ))}
                    </select>
                  )}
                  {jobs.length === 0 && !loadingJobs && (
                    <p className="text-sm text-red-600 mt-1">
                      No jobs found. Please create a job first before creating a test.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    name="durationMinutes"
                    value={testData.durationMinutes}
                    onChange={handleTestDataChange}
                    min="15"
                    max="180"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    required
                  />
                </div>
              </div>

              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Test Description
                </label>
                <textarea
                  name="description"
                  value={testData.description}
                  onChange={handleTestDataChange}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Describe what this test evaluates..."
                />
              </div>
            </div>

            {/* Question Builder */}
            <div className="bg-indigo-50 rounded-xl p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Add Question</h2>
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Question Type
                    </label>
                    <select
                      name="type"
                      value={currentQuestion.type}
                      onChange={handleQuestionChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="mcq">Multiple Choice</option>
                      <option value="short">Short Answer</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Points
                    </label>
                    <input
                      type="number"
                      name="points"
                      value={currentQuestion.points}
                      onChange={handleQuestionChange}
                      min="1"
                      max="10"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Question *
                  </label>
                  <textarea
                    name="q"
                    value={currentQuestion.q}
                    onChange={handleQuestionChange}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter your question here..."
                  />
                </div>

                {currentQuestion.type === 'mcq' && (
                  <>
                    <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Answer Choices *
                      </label>
                      <div className="space-y-3">
                        {currentQuestion.choices.map((choice, index) => (
                          <div key={index} className="flex items-center space-x-3">
                            <span className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center font-medium text-sm">
                              {String.fromCharCode(65 + index)}
                            </span>
                            <input
                              type="text"
                              value={choice}
                              onChange={(e) => handleChoiceChange(index, e.target.value)}
                              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              placeholder={`Enter choice ${String.fromCharCode(65 + index)}`}
                            />
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        * At least 2 choices are required. Enter the text for each answer option.
                      </p>
                    </div>

                    <div className="bg-green-50 p-4 rounded-lg border-2 border-green-200">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Correct Answer *
                      </label>
                      <select
                        name="correctAnswer"
                        value={currentQuestion.correctAnswer}
                        onChange={handleQuestionChange}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      >
                        <option value="">Select the correct answer...</option>
                        {currentQuestion.choices.map((choice, index) => {
                          const letter = String.fromCharCode(65 + index);
                          return choice.trim() ? (
                            <option key={index} value={letter}>
                              {letter}. {choice}
                            </option>
                          ) : null;
                        })}
                      </select>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={addQuestion}
                  className="w-full px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                  Add Question
                </button>
              </div>
            </div>

            {/* Questions List */}
            {testData.questions.length > 0 && (
              <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Questions ({testData.questions.length})
                </h2>
                <div className="space-y-4">
                  {testData.questions.map((question, index) => (
                    <div key={index} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-medium text-gray-900">
                          Question {index + 1} ({question.type.toUpperCase()}) - {question.points} points
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeQuestion(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                      <p className="text-gray-700 mb-2">{question.q}</p>
                      {question.type === 'mcq' && (
                        <div className="text-sm text-gray-600">
                          <div>Choices: {question.choices.join(', ')}</div>
                          <div>Correct Answer: <span className="font-medium">{question.correctAnswer}</span></div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Submit Buttons */}
            <div className="flex gap-4 pt-6">
              <button
                type="button"
                onClick={() => navigate('/recruiter/dashboard')}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating Test...' : 'Create Test'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TestCreate;
