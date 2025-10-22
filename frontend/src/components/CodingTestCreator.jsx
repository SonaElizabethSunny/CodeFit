import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';
import Navbar from './Navbar';
import Editor from '@monaco-editor/react';

const CodingTestCreator = () => {
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  const [testData, setTestData] = useState({
    title: '',
    description: '',
    duration: 120, // 2 hours default
    startDateTime: '',
    endDateTime: '',
    allowedLanguages: ['python', 'javascript', 'java', 'cpp'],
    maxAttempts: 1,
    showResults: false,
    fullScreenRequired: true,
    tabSwitchLimit: 3,
    copyPasteDisabled: true,
    questions: []
  });

  const [currentQuestion, setCurrentQuestion] = useState({
    title: '',
    description: '',
    difficulty: 'Medium',
    languagesAllowed: ['python', 'javascript', 'java', 'cpp'],
    sampleInput: '',
    sampleOutput: '',
    testCases: [{ input: '', expectedOutput: '', isHidden: true }],
    marks: 10,
    timeLimit: 2,
    memoryLimit: 128
  });

  const [activeTab, setActiveTab] = useState('basic');
  const [previewCode, setPreviewCode] = useState('# Write your solution here\ndef solve():\n    pass');
  const [previewLanguage, setPreviewLanguage] = useState('python');
  const [loading, setLoading] = useState(false);

  const languageOptions = [
    { value: 'python', label: 'Python', extension: 'py' },
    { value: 'javascript', label: 'JavaScript', extension: 'js' },
    { value: 'java', label: 'Java', extension: 'java' },
    { value: 'cpp', label: 'C++', extension: 'cpp' },
    { value: 'c', label: 'C', extension: 'c' },
    { value: 'csharp', label: 'C#', extension: 'cs' },
    { value: 'go', label: 'Go', extension: 'go' },
    { value: 'rust', label: 'Rust', extension: 'rs' }
  ];

  const difficultyOptions = ['Easy', 'Medium', 'Hard'];

  const handleInputChange = (field, value) => {
    setTestData(prev => ({ ...prev, [field]: value }));
  };

  const handleQuestionChange = (field, value) => {
    setCurrentQuestion(prev => ({ ...prev, [field]: value }));
  };

  const handleLanguageToggle = (language) => {
    const updatedLanguages = currentQuestion.languagesAllowed.includes(language)
      ? currentQuestion.languagesAllowed.filter(lang => lang !== language)
      : [...currentQuestion.languagesAllowed, language];
    
    setCurrentQuestion(prev => ({ ...prev, languagesAllowed: updatedLanguages }));
  };

  const addTestCase = () => {
    setCurrentQuestion(prev => ({
      ...prev,
      testCases: [...prev.testCases, { input: '', expectedOutput: '', isHidden: true }]
    }));
  };

  const updateTestCase = (index, field, value) => {
    const updatedTestCases = [...currentQuestion.testCases];
    updatedTestCases[index][field] = value;
    setCurrentQuestion(prev => ({ ...prev, testCases: updatedTestCases }));
  };

  const removeTestCase = (index) => {
    if (currentQuestion.testCases.length > 1) {
      const updatedTestCases = currentQuestion.testCases.filter((_, i) => i !== index);
      setCurrentQuestion(prev => ({ ...prev, testCases: updatedTestCases }));
    }
  };

  const addQuestion = () => {
    if (!currentQuestion.title || !currentQuestion.description || currentQuestion.testCases.length === 0) {
      alert('Please fill in all required fields for the question');
      return;
    }

    setTestData(prev => ({
      ...prev,
      questions: [...prev.questions, { ...currentQuestion, id: Date.now() }]
    }));

    // Reset current question
    setCurrentQuestion({
      title: '',
      description: '',
      difficulty: 'Medium',
      languagesAllowed: ['python', 'javascript', 'java', 'cpp'],
      sampleInput: '',
      sampleOutput: '',
      testCases: [{ input: '', expectedOutput: '', isHidden: true }],
      marks: 10,
      timeLimit: 2,
      memoryLimit: 128
    });

    setActiveTab('basic');
  };

  const removeQuestion = (index) => {
    setTestData(prev => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!testData.title || !testData.description || !testData.startDateTime || testData.questions.length === 0) {
      alert('Please fill in all required fields and add at least one question');
      return;
    }

    setLoading(true);

    try {
      const response = await fetchAPI('/api/coding-tests', 'POST', testData, token);
      
      if (response.success) {
        alert('Coding test created successfully!');
        navigate('/recruiter/dashboard');
      } else {
        alert(response.message || 'Failed to create coding test');
      }
    } catch (error) {
      console.error('Error creating coding test:', error);
      alert('Failed to create coding test: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const codeTemplates = {
    python: '# Write your solution here\ndef solve():\n    pass\n\n# Example usage\nif __name__ == "__main__":\n    solve()',
    javascript: '// Write your solution here\nfunction solve() {\n    // Your code here\n}\n\n// Example usage\nsolve();',
    java: 'import java.util.*;\nimport java.io.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        Scanner scanner = new Scanner(System.in);\n        // Your code here\n        scanner.close();\n    }\n}',
    cpp: '#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\nint main() {\n    // Your code here\n    return 0;\n}'
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="py-8">
        <div className="max-w-6xl mx-auto px-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Coding Test</h1>
            <p className="text-gray-600">Build a comprehensive coding assessment with multiple questions</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Basic Information */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h2 className="text-xl font-semibold mb-4">Basic Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Test Title *
                  </label>
                  <input
                    type="text"
                    value={testData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g., Technical Round - Coding Assessment"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Duration (minutes) *
                  </label>
                  <input
                    type="number"
                    value={testData.duration}
                    onChange={(e) => handleInputChange('duration', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    min="30"
                    max="480"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={testData.startDateTime}
                    onChange={(e) => handleInputChange('startDateTime', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date & Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={testData.endDateTime}
                    onChange={(e) => handleInputChange('endDateTime', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  value={testData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows="4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Describe the test objectives, instructions, and any special requirements..."
                  required
                />
              </div>
            </div>

            {/* Questions Section */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Questions ({testData.questions.length})</h2>
                <button
                  type="button"
                  onClick={addQuestion}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  Add Question
                </button>
              </div>

              {/* Question Form */}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 mb-6">
                <div className="flex space-x-4 mb-6">
                  <button
                    type="button"
                    onClick={() => setActiveTab('basic')}
                    className={`px-4 py-2 rounded-md transition-colors ${
                      activeTab === 'basic' 
                        ? 'bg-indigo-600 text-white' 
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    Basic Info
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('testcases')}
                    className={`px-4 py-2 rounded-md transition-colors ${
                      activeTab === 'testcases' 
                        ? 'bg-indigo-600 text-white' 
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    Test Cases
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('preview')}
                    className={`px-4 py-2 rounded-md transition-colors ${
                      activeTab === 'preview' 
                        ? 'bg-indigo-600 text-white' 
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    Code Preview
                  </button>
                </div>

                {activeTab === 'basic' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Question Title *
                        </label>
                        <input
                          type="text"
                          value={currentQuestion.title}
                          onChange={(e) => handleQuestionChange('title', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          placeholder="e.g., Two Sum Problem"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Difficulty
                        </label>
                        <select
                          value={currentQuestion.difficulty}
                          onChange={(e) => handleQuestionChange('difficulty', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {difficultyOptions.map(diff => (
                            <option key={diff} value={diff}>{diff}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Marks
                        </label>
                        <input
                          type="number"
                          value={currentQuestion.marks}
                          onChange={(e) => handleQuestionChange('marks', parseInt(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          min="1"
                          max="100"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Time Limit (seconds)
                        </label>
                        <input
                          type="number"
                          value={currentQuestion.timeLimit}
                          onChange={(e) => handleQuestionChange('timeLimit', parseInt(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          min="1"
                          max="10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Problem Description *
                      </label>
                      <textarea
                        value={currentQuestion.description}
                        onChange={(e) => handleQuestionChange('description', e.target.value)}
                        rows="6"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Describe the problem statement, constraints, and requirements..."
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Sample Input
                        </label>
                        <textarea
                          value={currentQuestion.sampleInput}
                          onChange={(e) => handleQuestionChange('sampleInput', e.target.value)}
                          rows="3"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          placeholder="Example input for the problem"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Sample Output
                        </label>
                        <textarea
                          value={currentQuestion.sampleOutput}
                          onChange={(e) => handleQuestionChange('sampleOutput', e.target.value)}
                          rows="3"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          placeholder="Expected output for the sample input"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Allowed Languages
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {languageOptions.map(lang => (
                          <button
                            key={lang.value}
                            type="button"
                            onClick={() => handleLanguageToggle(lang.value)}
                            className={`px-3 py-1 rounded-full text-sm transition-colors ${
                              currentQuestion.languagesAllowed.includes(lang.value)
                                ? 'bg-indigo-600 text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            }`}
                          >
                            {lang.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'testcases' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-medium">Test Cases</h3>
                      <button
                        type="button"
                        onClick={addTestCase}
                        className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                      >
                        Add Test Case
                      </button>
                    </div>

                    {currentQuestion.testCases.map((testCase, index) => (
                      <div key={index} className="border border-gray-300 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium">Test Case {index + 1}</h4>
                          <div className="flex items-center space-x-2">
                            <label className="flex items-center">
                              <input
                                type="checkbox"
                                checked={testCase.isHidden}
                                onChange={(e) => updateTestCase(index, 'isHidden', e.target.checked)}
                                className="mr-2"
                              />
                              <span className="text-sm">Hidden</span>
                            </label>
                            {currentQuestion.testCases.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeTestCase(index)}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Input
                            </label>
                            <textarea
                              value={testCase.input}
                              onChange={(e) => updateTestCase(index, 'input', e.target.value)}
                              rows="3"
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              placeholder="Input for this test case"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Expected Output
                            </label>
                            <textarea
                              value={testCase.expectedOutput}
                              onChange={(e) => updateTestCase(index, 'expectedOutput', e.target.value)}
                              rows="3"
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              placeholder="Expected output for this input"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'preview' && (
                  <div className="space-y-4">
                    <div className="flex items-center space-x-4">
                      <label className="text-sm font-medium text-gray-700">
                        Preview Language:
                      </label>
                      <select
                        value={previewLanguage}
                        onChange={(e) => {
                          setPreviewLanguage(e.target.value);
                          setPreviewCode(codeTemplates[e.target.value] || '');
                        }}
                        className="px-3 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {languageOptions.map(lang => (
                          <option key={lang.value} value={lang.value}>{lang.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="border border-gray-300 rounded-lg overflow-hidden">
                      <Editor
                        height="400px"
                        language={previewLanguage}
                        theme="vs-dark"
                        value={previewCode}
                        onChange={(value) => setPreviewCode(value || '')}
                        options={{
                          minimap: { enabled: false },
                          fontSize: 14,
                          lineNumbers: 'on',
                          roundedSelection: false,
                          scrollBeyondLastLine: false,
                          automaticLayout: true
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Added Questions List */}
              {testData.questions.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium mb-4">Added Questions</h3>
                  <div className="space-y-3">
                    {testData.questions.map((question, index) => (
                      <div key={question.id} className="flex items-center justify-between p-4 border border-gray-300 rounded-lg">
                        <div>
                          <h4 className="font-medium">{question.title}</h4>
                          <p className="text-sm text-gray-600">
                            {question.difficulty} • {question.marks} marks • {question.testCases.length} test cases
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeQuestion(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => navigate('/recruiter/dashboard')}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Coding Test'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CodingTestCreator;
