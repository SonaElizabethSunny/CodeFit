import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';
import Navbar from './Navbar';

const EnhancedTestCreate = () => {
  const navigate = useNavigate();
  const { token } = useContext(AuthContext);
  
  const [activeMethod, setActiveMethod] = useState('manual');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // File upload state
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreview, setUploadPreview] = useState(null);
  
  // AI generation state
  const [aiConfig, setAiConfig] = useState({
    numQuestions: 5,
    difficulty: 'medium',
    languages: ['javascript', 'python'],
    topics: ['arrays', 'strings'],
    format: 'coding'
  });
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  
  // Test metadata
  const [testMetadata, setTestMetadata] = useState({
    title: '',
    description: '',
    totalTimeMinutes: 60,
    type: 'technical',
    antiCheat: {
      restrictCopyPaste: true,
      detectTabSwitch: true,
      maxTabSwitches: 3
    }
  });

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploadFile(file);
    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('questionFile', file);
      formData.append('recruiterId', 'current-recruiter');

      const response = await fetch('/api/tests-v2/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();
      setUploadPreview(result);
      
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const generateQuestions = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetchAPI('/api/tests-v2/generate', 'POST', aiConfig, token);
      setGeneratedQuestions(response.questions);
    } catch (err) {
      setError(err.message || 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  const createTest = async (questions) => {
    setLoading(true);
    try {
      const testData = {
        ...testMetadata,
        questions
      };
      
      const response = await fetchAPI('/api/tests', 'POST', testData, token);
      navigate('/recruiter/dashboard');
    } catch (err) {
      setError(err.message || 'Test creation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Navbar />
      
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Create Enhanced Test</h1>
          
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          {/* Method Selection */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Choose Creation Method</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { id: 'manual', title: 'Manual Creation', desc: 'Create questions manually' },
                { id: 'upload', title: 'File Upload', desc: 'Upload CSV/JSON/ZIP files' },
                { id: 'ai', title: 'AI Generation', desc: 'Generate with OpenAI' },
                { id: 'bank', title: 'Question Bank', desc: 'Select from existing questions' }
              ].map(method => (
                <button
                  key={method.id}
                  onClick={() => setActiveMethod(method.id)}
                  className={`p-4 rounded-lg border-2 text-left transition-all ${
                    activeMethod === method.id
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="font-semibold">{method.title}</div>
                  <div className="text-sm text-gray-600">{method.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Test Metadata */}
          <div className="mb-8 p-6 bg-gray-50 rounded-lg">
            <h3 className="text-lg font-semibold mb-4">Test Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Test Title</label>
                <input
                  type="text"
                  value={testMetadata.title}
                  onChange={(e) => setTestMetadata({...testMetadata, title: e.target.value})}
                  className="w-full p-3 border rounded-lg"
                  placeholder="e.g., JavaScript Developer Assessment"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Duration (minutes)</label>
                <input
                  type="number"
                  value={testMetadata.totalTimeMinutes}
                  onChange={(e) => setTestMetadata({...testMetadata, totalTimeMinutes: parseInt(e.target.value)})}
                  className="w-full p-3 border rounded-lg"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium mb-2">Description</label>
              <textarea
                value={testMetadata.description}
                onChange={(e) => setTestMetadata({...testMetadata, description: e.target.value})}
                className="w-full p-3 border rounded-lg"
                rows="3"
                placeholder="Describe the test objectives and requirements..."
              />
            </div>
          </div>

          {/* Method-specific content */}
          {activeMethod === 'upload' && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold mb-4">Upload Question File</h3>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <input
                  type="file"
                  accept=".csv,.json,.zip"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <div className="text-4xl mb-4">📁</div>
                  <div className="text-lg font-medium mb-2">Upload Questions</div>
                  <div className="text-gray-600">Supports CSV, JSON, and ZIP files</div>
                </label>
              </div>
              
              {uploadPreview && (
                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-semibold text-green-800 mb-2">
                    ✓ {uploadPreview.questionsCount} questions processed
                  </h4>
                  <button
                    onClick={() => createTest(uploadPreview.questions)}
                    disabled={loading}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    Create Test with Uploaded Questions
                  </button>
                </div>
              )}
            </div>
          )}

          {activeMethod === 'ai' && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold mb-4">AI Question Generation</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Number of Questions</label>
                  <input
                    type="number"
                    value={aiConfig.numQuestions}
                    onChange={(e) => setAiConfig({...aiConfig, numQuestions: parseInt(e.target.value)})}
                    className="w-full p-3 border rounded-lg"
                    min="1" max="20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Difficulty</label>
                  <select
                    value={aiConfig.difficulty}
                    onChange={(e) => setAiConfig({...aiConfig, difficulty: e.target.value})}
                    className="w-full p-3 border rounded-lg"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Programming Languages</label>
                  <div className="flex flex-wrap gap-2">
                    {['javascript', 'python', 'java', 'cpp'].map(lang => (
                      <label key={lang} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={aiConfig.languages.includes(lang)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setAiConfig({...aiConfig, languages: [...aiConfig.languages, lang]});
                            } else {
                              setAiConfig({...aiConfig, languages: aiConfig.languages.filter(l => l !== lang)});
                            }
                          }}
                          className="mr-2"
                        />
                        {lang}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Topics</label>
                  <input
                    type="text"
                    value={aiConfig.topics.join(', ')}
                    onChange={(e) => setAiConfig({...aiConfig, topics: e.target.value.split(',').map(t => t.trim())})}
                    className="w-full p-3 border rounded-lg"
                    placeholder="arrays, strings, algorithms"
                  />
                </div>
              </div>
              
              <button
                onClick={generateQuestions}
                disabled={loading}
                className="mt-4 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                {loading ? 'Generating...' : '🤖 Generate Questions'}
              </button>
              
              {generatedQuestions.length > 0 && (
                <div className="mt-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                  <h4 className="font-semibold text-purple-800 mb-2">
                    ✓ {generatedQuestions.length} questions generated
                  </h4>
                  <button
                    onClick={() => createTest(generatedQuestions)}
                    disabled={loading}
                    className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                  >
                    Create Test with AI Questions
                  </button>
                </div>
              )}
            </div>
          )}

          {activeMethod === 'manual' && (
            <div className="text-center py-8">
              <div className="text-gray-600 mb-4">Manual test creation</div>
              <button
                onClick={() => navigate('/recruiter/create-test')}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Go to Manual Creator
              </button>
            </div>
          )}

          {activeMethod === 'bank' && (
            <div className="text-center py-8">
              <div className="text-gray-600 mb-4">Question bank coming soon</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EnhancedTestCreate;
