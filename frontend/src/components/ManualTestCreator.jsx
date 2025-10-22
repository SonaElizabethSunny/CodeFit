import React, { useState, useRef } from 'react';
import { toast } from 'react-toastify';
import fetchAPI from '../utils/fetchAPI';

const ManualTestCreator = () => {
  const [activeTab, setActiveTab] = useState('mcq');
  const [testDetails, setTestDetails] = useState({
    title: '',
    description: '',
    duration: 60,
    instructions: 'Please read all questions carefully and answer to the best of your ability.'
  });
  
  const [questions, setQuestions] = useState([]);
  const [codingQuestions, setCodingQuestions] = useState([]);
  const [csvFile, setCsvFile] = useState(null);
  const [csvPreview, setCsvPreview] = useState(null);
  const [loading, setLoading] = useState(false); 
  
  const fileInputRef = useRef(null);

  // Handle test details change
  const handleTestDetailsChange = (field, value) => {
    setTestDetails(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Add new MCQ/Descriptive question
  const addQuestion = () => {
    const newQuestion = {
      id: Date.now(),
      title: '',
      description: '',
      type: 'MCQ',
      marks: 1,
      options: { A: '', B: '', C: '', D: '' },
      correctAnswer: 'A'
    };
    setQuestions(prev => [...prev, newQuestion]);
  };

  // Update question
  const updateQuestion = (id, field, value) => {
    setQuestions(prev => prev.map(q => 
      q.id === id ? { ...q, [field]: value } : q
    ));
  };

  // Update question option
  const updateQuestionOption = (id, option, value) => {
    setQuestions(prev => prev.map(q => 
      q.id === id ? { 
        ...q, 
        options: { ...q.options, [option]: value }
      } : q
    ));
  };

  // Remove question
  const removeQuestion = (id) => {
    setQuestions(prev => prev.filter(q => q.id !== id));
  };

  // Add new coding question
  const addCodingQuestion = () => {
    const newCodingQuestion = {
      id: Date.now(),
      title: '',
      description: '',
      constraints: '',
      sampleInput: '',
      sampleOutput: '',
      points: 10,
      timeLimit: 30,
      allowedLanguages: ['javascript', 'python'],
      testCases: [
        { input: '', expectedOutput: '', isHidden: false }
      ]
    };
    setCodingQuestions(prev => [...prev, newCodingQuestion]);
  };

  // Update coding question
  const updateCodingQuestion = (id, field, value) => {
    setCodingQuestions(prev => prev.map(q => 
      q.id === id ? { ...q, [field]: value } : q
    ));
  };

  // Update coding question test case
  const updateTestCase = (questionId, testCaseIndex, field, value) => {
    setCodingQuestions(prev => prev.map(q => 
      q.id === questionId ? {
        ...q,
        testCases: q.testCases.map((tc, index) => 
          index === testCaseIndex ? { ...tc, [field]: value } : tc
        )
      } : q
    ));
  };

  // Add test case to coding question
  const addTestCase = (questionId) => {
    setCodingQuestions(prev => prev.map(q => 
      q.id === questionId ? {
        ...q,
        testCases: [...q.testCases, { input: '', expectedOutput: '', isHidden: false }]
      } : q
    ));
  };

  // Remove coding question
  const removeCodingQuestion = (id) => {
    setCodingQuestions(prev => prev.filter(q => q.id !== id));
  };

  // Handle CSV file selection
  const handleCsvFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setCsvFile(file);
      setCsvPreview(null);
    }
  };

  // Upload and preview CSV
  const uploadCsv = async () => {
    if (!csvFile) {
      toast.error('Please select a CSV file');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('csvFile', csvFile);

    try {
      console.log('Uploading CSV file...');
      const response = await fetchAPI('http://localhost:3000/api/manual-tests/upload-debug', {
        method: 'POST',
        body: formData
      });
      console.log('Upload response:', response);

      if (response.success) {
        setCsvPreview(response.data);
        toast.success(`Successfully parsed ${response.data.questions.length} questions`);
        
        if (response.data.errors && response.data.errors.length > 0) {
          toast.warning(`${response.data.errors.length} rows had errors`);
        }
      } else {
        toast.error(response.message || 'Failed to upload CSV');
      }
    } catch (error) {
      console.error('CSV upload error:', error);
      console.error('Error details:', error.message, error.stack);
      toast.error(`Failed to upload CSV file: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Use CSV questions
  const useCsvQuestions = () => {
    if (!csvPreview) return;

    const mcqQuestions = csvPreview.questions.filter(q => q.type === 'MCQ');
    const descriptiveQuestions = csvPreview.questions.filter(q => q.type === 'DESCRIPTIVE');
    const codingQuestionsFromCsv = csvPreview.questions.filter(q => q.type === 'CODING');

    // Add MCQ and Descriptive questions
    const newQuestions = [...mcqQuestions, ...descriptiveQuestions].map(q => ({
      ...q,
      id: Date.now() + Math.random()
    }));

    // Add Coding questions
    const newCodingQuestions = codingQuestionsFromCsv.map(q => ({
      ...q,
      id: Date.now() + Math.random(),
      testCases: q.testCases || [{ input: '', expectedOutput: '', isHidden: false }]
    }));

    setQuestions(prev => [...prev, ...newQuestions]);
    setCodingQuestions(prev => [...prev, ...newCodingQuestions]);
    
    setCsvPreview(null);
    setCsvFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    
    toast.success('CSV questions added successfully');
  };

  // Save test
  const saveTest = async (status = 'draft') => {
    if (!testDetails.title || !testDetails.description) {
      toast.error('Please fill in test title and description');
      return;
    }

    if (questions.length === 0 && codingQuestions.length === 0) {
      toast.error('Please add at least one question');
      return;
    }

    setLoading(true);

    try {
      const testData = {
        ...testDetails,
        questions: questions.map(q => ({ ...q, id: undefined })),
        codingQuestions: codingQuestions.map(q => ({ ...q, id: undefined })),
        status
      };

      const response = await fetchAPI('http://localhost:3000/api/manual-tests/manual-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(testData)
      });

      if (response.success) {
        toast.success(`Test ${status === 'draft' ? 'saved as draft' : 'published'} successfully`);
        
        // Reset form
        setTestDetails({
          title: '',
          description: '',
          duration: 60,
          instructions: 'Please read all questions carefully and answer to the best of your ability.'
        });
        setQuestions([]);
        setCodingQuestions([]);
      } else {
        toast.error(response.message || 'Failed to save test');
      }
    } catch (error) {
      console.error('Save test error:', error);
      toast.error('Failed to save test');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Create Manual Test</h1>
        <p className="text-gray-600">Create tests by uploading CSV files or adding questions manually</p>
      </div>

      {/* Test Details */}
      <div className="bg-gray-50 p-6 rounded-lg mb-8">
        <h2 className="text-xl font-semibold mb-4">Test Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Test Title</label>
            <input
              type="text"
              value={testDetails.title}
              onChange={(e) => handleTestDetailsChange('title', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter test title"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Duration (minutes)</label>
            <input
              type="number"
              value={testDetails.duration}
              onChange={(e) => handleTestDetailsChange('duration', parseInt(e.target.value))}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              min="1"
            />
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Test Description</label>
          <textarea
            value={testDetails.description}
            onChange={(e) => handleTestDetailsChange('description', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            rows="3"
            placeholder="Enter test description"
          />
        </div>
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Instructions</label>
          <textarea
            value={testDetails.instructions}
            onChange={(e) => handleTestDetailsChange('instructions', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            rows="2"
          />
        </div>
      </div>

      {/* CSV Upload Section */}
      <div className="bg-blue-50 p-6 rounded-lg mb-8">
        <h2 className="text-xl font-semibold mb-4">Upload Questions from CSV</h2>
        <div className="flex items-center gap-4 mb-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleCsvFileChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          <button
            onClick={uploadCsv}
            disabled={!csvFile || loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Uploading...' : 'Upload & Preview'}
          </button>
        </div>
        
        <div className="text-sm text-gray-600">
          <p className="mb-2"><strong>Supported CSV Formats:</strong></p>
          <p className="mb-1"><strong>Format 1:</strong> QuestionID, Topic, Difficulty, Question, OptionA, OptionB, OptionC, OptionD, CorrectAnswer</p>
          <p className="mb-2"><strong>Format 2:</strong> question_title, question_description, question_type, marks, optionA, optionB, optionC, optionD, correct_answer</p>
          <p>Question types: MCQ, Descriptive, Coding</p>
        </div>

        {csvPreview && (
          <div className="mt-4 p-4 bg-white rounded-md border">
            <h3 className="font-semibold mb-2">Preview ({csvPreview.questions.length} questions)</h3>
            <div className="max-h-40 overflow-y-auto">
              {csvPreview.questions.slice(0, 3).map((q, index) => (
                <div key={index} className="mb-2 p-2 bg-gray-50 rounded text-sm">
                  <strong>{q.title}</strong> ({q.type}, {q.marks} marks)
                </div>
              ))}
              {csvPreview.questions.length > 3 && (
                <p className="text-gray-500 text-sm">... and {csvPreview.questions.length - 3} more</p>
              )}
            </div>
            <button
              onClick={useCsvQuestions}
              className="mt-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              Use These Questions
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('mcq')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'mcq'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              MCQ / Descriptive Questions ({questions.length})
            </button>
            <button
              onClick={() => setActiveTab('coding')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'coding'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Coding Questions ({codingQuestions.length})
            </button>
          </nav>
        </div>
      </div>

      {/* MCQ/Descriptive Tab */}
      {activeTab === 'mcq' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">MCQ / Descriptive Questions</h2>
            <button
              onClick={addQuestion}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Add Question
            </button>
          </div>

          {questions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No questions added yet. Click "Add Question" or upload a CSV file.
            </div>
          ) : (
            <div className="space-y-6">
              {questions.map((question, index) => (
                <div key={question.id} className="border border-gray-200 rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-medium">Question {index + 1}</h3>
                    <button
                      onClick={() => removeQuestion(question.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Question Title</label>
                      <input
                        type="text"
                        value={question.title}
                        onChange={(e) => updateQuestion(question.id, 'title', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter question title"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                        <select
                          value={question.type}
                          onChange={(e) => updateQuestion(question.id, 'type', e.target.value)}
                          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="MCQ">MCQ</option>
                          <option value="Descriptive">Descriptive</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Marks</label>
                        <input
                          type="number"
                          value={question.marks}
                          onChange={(e) => updateQuestion(question.id, 'marks', parseInt(e.target.value))}
                          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="1"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Question Description</label>
                    <textarea
                      value={question.description}
                      onChange={(e) => updateQuestion(question.id, 'description', e.target.value)}
                      className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      rows="3"
                      placeholder="Enter question description"
                    />
                  </div>

                  {question.type === 'MCQ' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Options</label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        {['A', 'B', 'C', 'D'].map(option => (
                          <div key={option}>
                            <label className="block text-sm font-medium text-gray-600 mb-1">Option {option}</label>
                            <input
                              type="text"
                              value={question.options[option]}
                              onChange={(e) => updateQuestionOption(question.id, option, e.target.value)}
                              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                              placeholder={`Enter option ${option}`}
                            />
                          </div>
                        ))}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Correct Answer</label>
                        <select
                          value={question.correctAnswer}
                          onChange={(e) => updateQuestion(question.id, 'correctAnswer', e.target.value)}
                          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                          <option value="D">D</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Coding Tab */}
      {activeTab === 'coding' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Coding Questions</h2>
            <button
              onClick={addCodingQuestion}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              Add Coding Question
            </button>
          </div>

          {codingQuestions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No coding questions added yet. Click "Add Coding Question" to get started.
            </div>
          ) : (
            <div className="space-y-8">
              {codingQuestions.map((question, index) => (
                <div key={question.id} className="border border-gray-200 rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-medium">Coding Question {index + 1}</h3>
                    <button
                      onClick={() => removeCodingQuestion(question.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Question Title</label>
                      <input
                        type="text"
                        value={question.title}
                        onChange={(e) => updateCodingQuestion(question.id, 'title', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter coding question title"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Points</label>
                        <input
                          type="number"
                          value={question.points}
                          onChange={(e) => updateCodingQuestion(question.id, 'points', parseInt(e.target.value))}
                          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="1"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Time (min)</label>
                        <input
                          type="number"
                          value={question.timeLimit}
                          onChange={(e) => updateCodingQuestion(question.id, 'timeLimit', parseInt(e.target.value))}
                          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="1"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Problem Description</label>
                    <textarea
                      value={question.description}
                      onChange={(e) => updateCodingQuestion(question.id, 'description', e.target.value)}
                      className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      rows="4"
                      placeholder="Describe the coding problem..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Sample Input</label>
                      <textarea
                        value={question.sampleInput}
                        onChange={(e) => updateCodingQuestion(question.id, 'sampleInput', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        rows="3"
                        placeholder="Sample input..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Sample Output</label>
                      <textarea
                        value={question.sampleOutput}
                        onChange={(e) => updateCodingQuestion(question.id, 'sampleOutput', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        rows="3"
                        placeholder="Expected output..."
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Constraints</label>
                    <textarea
                      value={question.constraints}
                      onChange={(e) => updateCodingQuestion(question.id, 'constraints', e.target.value)}
                      className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      rows="2"
                      placeholder="Problem constraints..."
                    />
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Allowed Languages</label>
                    <div className="flex flex-wrap gap-2">
                      {['javascript', 'python', 'java', 'cpp', 'c'].map(lang => (
                        <label key={lang} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={question.allowedLanguages.includes(lang)}
                            onChange={(e) => {
                              const newLanguages = e.target.checked
                                ? [...question.allowedLanguages, lang]
                                : question.allowedLanguages.filter(l => l !== lang);
                              updateCodingQuestion(question.id, 'allowedLanguages', newLanguages);
                            }}
                            className="mr-2"
                          />
                          <span className="capitalize">{lang}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium text-gray-700">Test Cases</label>
                      <button
                        onClick={() => addTestCase(question.id)}
                        className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
                      >
                        Add Test Case
                      </button>
                    </div>
                    <div className="space-y-2">
                      {question.testCases.map((testCase, tcIndex) => (
                        <div key={tcIndex} className="grid grid-cols-1 md:grid-cols-3 gap-2 p-3 bg-gray-50 rounded">
                          <div>
                            <input
                              type="text"
                              value={testCase.input}
                              onChange={(e) => updateTestCase(question.id, tcIndex, 'input', e.target.value)}
                              className="w-full p-2 border border-gray-300 rounded text-sm"
                              placeholder="Input"
                            />
                          </div>
                          <div>
                            <input
                              type="text"
                              value={testCase.expectedOutput}
                              onChange={(e) => updateTestCase(question.id, tcIndex, 'expectedOutput', e.target.value)}
                              className="w-full p-2 border border-gray-300 rounded text-sm"
                              placeholder="Expected Output"
                            />
                          </div>
                          <div className="flex items-center">
                            <label className="flex items-center text-sm">
                              <input
                                type="checkbox"
                                checked={testCase.isHidden}
                                onChange={(e) => updateTestCase(question.id, tcIndex, 'isHidden', e.target.checked)}
                                className="mr-2"
                              />
                              Hidden
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-8 flex justify-end space-x-4">
        <button
          onClick={() => saveTest('draft')}
          disabled={loading}
          className="px-6 py-3 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save as Draft'}
        </button>
        <button
          onClick={() => saveTest('published')}
          disabled={loading}
          className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Publishing...' : 'Publish Test'}
        </button>
      </div>
    </div>
  );
};

export default ManualTestCreator;
