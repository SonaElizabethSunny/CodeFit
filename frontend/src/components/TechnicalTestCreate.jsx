import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';

const TechnicalTestCreate = () => {
  const { testId } = useParams();
  const isEditing = Boolean(testId);
  const [testData, setTestData] = useState({
    title: '',
    description: '',
    type: 'technical',
    durationMinutes: 120,

    startDateTime: '',
    jobId: '',
    questions: []
  });
  const [currentQuestion, setCurrentQuestion] = useState({
    title: '',
    description: '',
    type: 'coding',
    points: 10,
    difficulty: 'medium',
    allowedLanguages: ['javascript', 'python', 'java'],
    starterCode: {
      javascript: '// Write your solution here\nfunction solution() {\n    \n}',
      python: '# Write your solution here\ndef solution():\n    pass',
      java: '// Write your solution here\npublic class Solution {\n    public static void solution() {\n        \n    }\n}'
    },
    testCases: [
      { input: '', expectedOutput: '', isHidden: false, weight: 1 }
    ]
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
          type: test.type || 'technical',
          durationMinutes: test.totalTimeMinutes || 120,
          startDateTime: formatDateTimeLocal(test.startDateTime),
          jobId: test.jobId || '',
          questions: (test.questions || []).map((q) => ({
            title: q.title || '',
            description: q.description || '',
            type: q.type || 'coding',
            points: q.points ?? 10,
            difficulty: q.difficulty || 'medium',
            allowedLanguages: Array.isArray(q.allowedLanguages) && q.allowedLanguages.length > 0
              ? q.allowedLanguages
              : ['javascript', 'python', 'java'],
            starterCode: q.starterCode ? Object.fromEntries(Object.entries(q.starterCode)) : {
              javascript: '',
              python: '',
              java: ''
            },
            testCases: (q.testCases || []).map(tc => ({
              input: tc.input || '',
              expectedOutput: tc.expectedOutput || '',
              isHidden: Boolean(tc.isHidden),
              weight: tc.weight ?? 1
            }))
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
    setCurrentQuestion(prev => ({ ...prev, [name]: value }));
  };

  const handleLanguageChange = (e) => {
    const { value, checked } = e.target;
    const newLanguages = checked 
      ? [...currentQuestion.allowedLanguages, value]
      : currentQuestion.allowedLanguages.filter(lang => lang !== value);
    setCurrentQuestion(prev => ({ ...prev, allowedLanguages: newLanguages }));
  };

  const handleStarterCodeChange = (language, code) => {
    setCurrentQuestion(prev => ({
      ...prev,
      starterCode: {
        ...prev.starterCode,
        [language]: code
      }
    }));
  };

  const handleTestCaseChange = (index, field, value) => {
    const newTestCases = [...currentQuestion.testCases];
    newTestCases[index] = { ...newTestCases[index], [field]: value };
    setCurrentQuestion(prev => ({ ...prev, testCases: newTestCases }));
  };

  const addTestCase = () => {
    setCurrentQuestion(prev => ({
      ...prev,
      testCases: [...prev.testCases, { input: '', expectedOutput: '', isHidden: false, weight: 1 }]
    }));
  };

  const removeTestCase = (index) => {
    setCurrentQuestion(prev => ({
      ...prev,
      testCases: prev.testCases.filter((_, i) => i !== index)
    }));
  };

  const addQuestion = () => {
    if (!currentQuestion.title.trim()) {
      setError('Please enter a question title');
      return;
    }

    if (!currentQuestion.description.trim()) {
      setError('Please enter a question description');
      return;
    }

    if (currentQuestion.allowedLanguages.length === 0) {
      setError('Please select at least one programming language');
      return;
    }

    if (currentQuestion.testCases.length === 0) {
      setError('Please add at least one test case');
      return;
    }

    const newQuestion = {
      ...currentQuestion,
      testCases: currentQuestion.testCases.filter(tc => tc.input.trim() && tc.expectedOutput.trim())
    };

    setTestData(prev => ({
      ...prev,
      questions: [...prev.questions, newQuestion]
    }));

    // Reset current question
    setCurrentQuestion({
      title: '',
      description: '',
      type: 'coding',
      points: 10,
      difficulty: 'medium',
      allowedLanguages: ['javascript', 'python', 'java'],
      starterCode: {
        javascript: '// Write your solution here\nfunction solution() {\n    \n}',
        python: '# Write your solution here\ndef solution():\n    pass',
        java: '// Write your solution here\npublic class Solution {\n    public static void solution() {\n        \n    }\n}'
      },
      testCases: [
        { input: '', expectedOutput: '', isHidden: false, weight: 1 }
      ]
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
    
    // Reset previous errors and success messages
    setError('');
    setSuccess('');
    
    // Validate required fields
    if (!testData.title?.trim()) {
      setError('Please enter a test title');
      return;
    }
    
    if (!testData.description?.trim()) {
      setError('Please enter a test description');
      return;
    }

    if (!testData.jobId) {
      setError('Please select a job for this test');
      return;
    }

    if (!testData.startDateTime) {
      setError('Please select a test start date and time');
      return;
    }

    if (testData.questions.length === 0) {
      setError('Please add at least one coding question');
      return;
    }

    // Validate all questions have required fields
    for (let i = 0; i < testData.questions.length; i++) {
      const q = testData.questions[i];
      if (!q.title?.trim() || !q.description?.trim()) {
        setError(`Question ${i + 1} is missing required fields (title or description)`);
        return;
      }
      if (q.testCases.length === 0) {
        setError(`Question ${i + 1} must have at least one test case`);
        return;
      }
      // Validate test cases
      for (let j = 0; j < q.testCases.length; j++) {
        const tc = q.testCases[j];
        if (!tc.input?.trim() || !tc.expectedOutput?.trim()) {
          setError(`Question ${i + 1}, Test Case ${j + 1} is missing input or expected output`);
          return;
        }
      }
    }

    const start = new Date(testData.startDateTime);
    const now = new Date();
    
    if (isNaN(start.getTime())) {
      setError('Invalid start date/time format');
      return;
    }
    
    if (start <= now) {
      const diffMinutes = Math.ceil((now.getTime() - start.getTime()) / (1000 * 60));
      setError(`Start time must be in the future. Selected time is ${diffMinutes > 0 ? diffMinutes + ' minute(s) in the past' : 'too close to current time'}. Please select a time at least 1 minute from now.`);
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const startDate = new Date(testData.startDateTime);
      const durationMinutes = parseInt(testData.durationMinutes) || 120;
      const endDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);

      // Helper function to capitalize difficulty
      const capitalizeDifficulty = (diff) => {
        if (!diff) return 'Medium';
        return diff.charAt(0).toUpperCase() + diff.slice(1).toLowerCase();
      };

      const transformedData = {
        title: testData.title.trim(),
        description: testData.description.trim(),
        jobId: testData.jobId,
        duration: durationMinutes, // In minutes
        startDateTime: testData.startDateTime,
        endDateTime: endDate.toISOString(),
        questions: testData.questions.map(q => ({
          title: q.title.trim(),
          description: q.description.trim(),
          difficulty: capitalizeDifficulty(q.difficulty),
          languagesAllowed: q.allowedLanguages || ['python', 'javascript', 'java'],
          sampleInput: q.testCases[0]?.input || '',
          sampleOutput: q.testCases[0]?.expectedOutput || '',
          testCases: q.testCases.map(tc => ({
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            isHidden: tc.isHidden !== false // Default to true
          })),
          marks: q.points || 10,
          timeLimit: 2, // seconds
          memoryLimit: 128 // MB
        })),
        allowedLanguages: testData.questions[0]?.allowedLanguages || ['python', 'javascript', 'java'],
        maxAttempts: 1,
        showResults: false,
        fullScreenRequired: true,
        tabSwitchLimit: 3,
        copyPasteDisabled: true
      };

      console.log('Creating technical test:', transformedData);
      
      let response;
      if (isEditing) {
        response = await fetchAPI(`/api/coding-tests/${testId}`, 'PUT', transformedData, token);
        setSuccess('Technical test updated successfully!');
      } else {
        response = await fetchAPI('/api/coding-tests', 'POST', transformedData, token);
        setSuccess('Technical test created successfully!');
      }
      
      console.log('✅ Test creation response:', response);
      
      setTimeout(() => {
        navigate('/recruiter/dashboard');
      }, 2000);
    } catch (err) {
      console.error('❌ Error creating test:', err);
      console.error('❌ Error details:', JSON.stringify(err, null, 2));
      
      // Extract detailed error message from backend response
      let errorMessage = 'Failed to create coding test';
      if (err.message) {
        errorMessage = err.message;
      } else if (err.error) {
        errorMessage = err.error;
      } else if (err.data?.message) {
        errorMessage = err.data.message;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-8">
      <div className="max-w-6xl mx-auto px-6">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{isEditing ? 'Edit Technical Test' : 'Create Technical Test'}</h1>
            <p className="text-gray-600">Design a coding assessment for candidates</p>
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
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., Full Stack Developer Assessment"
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
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                    min="30"
                    max="300"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Describe what this technical test evaluates..."
                />
              </div>
            </div>

            {/* Question Builder */}
            <div className="bg-blue-50 rounded-xl p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Add Coding Question</h2>
              
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Question Title *
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={currentQuestion.title}
                      onChange={handleQuestionChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., Two Sum Problem"
                    />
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
                      max="50"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Difficulty
                    </label>
                    <select
                      name="difficulty"
                      value={currentQuestion.difficulty}
                      onChange={handleQuestionChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Question Description *
                  </label>
                  <textarea
                    name="description"
                    value={currentQuestion.description}
                    onChange={handleQuestionChange}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Describe the coding problem, requirements, and examples..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Allowed Languages *
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {['javascript', 'python', 'java', 'cpp', 'c', 'go', 'rust', 'typescript'].map(lang => (
                      <label key={lang} className="flex items-center">
                        <input
                          type="checkbox"
                          value={lang}
                          checked={currentQuestion.allowedLanguages.includes(lang)}
                          onChange={handleLanguageChange}
                          className="mr-2"
                        />
                        <span className="capitalize">{lang}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Starter Code */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Starter Code
                  </label>
                  <div className="space-y-4">
                    {currentQuestion.allowedLanguages.map(lang => (
                      <div key={lang}>
                        <label className="block text-sm font-medium text-gray-600 mb-1 capitalize">
                          {lang}
                        </label>
                        <textarea
                          value={currentQuestion.starterCode[lang] || ''}
                          onChange={(e) => handleStarterCodeChange(lang, e.target.value)}
                          rows={6}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder={`// ${lang} starter code`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Test Cases */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <label className="block text-sm font-medium text-gray-700">
                      Test Cases *
                    </label>
                    <button
                      type="button"
                      onClick={addTestCase}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Add Test Case
                    </button>
                  </div>
                  <div className="space-y-4">
                    {currentQuestion.testCases.map((testCase, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium">Test Case {index + 1}</h4>
                          <button
                            type="button"
                            onClick={() => removeTestCase(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">
                              Input
                            </label>
                            <textarea
                              value={testCase.input}
                              onChange={(e) => handleTestCaseChange(index, 'input', e.target.value)}
                              rows={3}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                              placeholder="Test input"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">
                              Expected Output
                            </label>
                            <textarea
                              value={testCase.expectedOutput}
                              onChange={(e) => handleTestCaseChange(index, 'expectedOutput', e.target.value)}
                              rows={3}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                              placeholder="Expected output"
                            />
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-4">
                          <label className="flex items-center">
                            <input
                              type="checkbox"
                              checked={testCase.isHidden}
                              onChange={(e) => handleTestCaseChange(index, 'isHidden', e.target.checked)}
                              className="mr-2"
                            />
                            Hidden Test Case
                          </label>
                          <div>
                            <label className="block text-sm font-medium text-gray-600">
                              Weight
                            </label>
                            <input
                              type="number"
                              value={testCase.weight}
                              onChange={(e) => handleTestCaseChange(index, 'weight', parseInt(e.target.value))}
                              min="1"
                              max="10"
                              className="w-20 px-2 py-1 border border-gray-300 rounded"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={addQuestion}
                  className="w-full py-3 px-6 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  Add Question to Test
                </button>
              </div>
            </div>

            {/* Added Questions */}
            {testData.questions.length > 0 && (
              <div className="bg-gray-50 rounded-xl p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Added Questions ({testData.questions.length})
                </h2>
                <div className="space-y-4">
                  {testData.questions.map((question, index) => (
                    <div key={index} className="bg-white border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{question.title}</h3>
                          <p className="text-sm text-gray-600 mt-1">{question.description}</p>
                          <div className="mt-2 flex items-center gap-4 text-sm text-gray-500">
                            <span>Points: {question.points}</span>
                            <span>Difficulty: {question.difficulty}</span>
                            <span>Languages: {question.allowedLanguages.join(', ')}</span>
                            <span>Test Cases: {question.testCases.length}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeQuestion(index)}
                          className="ml-4 text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-4 px-6 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-lg"
              >
                {loading ? 'Creating Technical Test...' : 'Create Technical Test'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/recruiter/dashboard')}
                className="px-6 py-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TechnicalTestCreate;

