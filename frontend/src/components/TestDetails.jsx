import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';
import Navbar from './Navbar';

const TestDetails = () => {
  const { testId } = useParams();
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [results, setResults] = useState([]);
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTestDetails();
    fetchTestResults();
  }, [testId]);

  const fetchTestDetails = async () => {
    try {
      const data = await fetchAPI(`/api/tests/${testId}`, 'GET', null, token);
      setTest(data);
    } catch (err) {
      setError(err.message || 'Failed to load test details');
    } finally {
      setLoading(false);
    }
  };

  const fetchTestResults = async () => {
    try {
      const data = await fetchAPI(`/api/tests/${testId}/results`, 'GET', null, token);
      setResults(data || []);
    } catch (err) {
      console.error('Failed to fetch test results:', err.message);
    }
  };

  const copyTestLink = () => {
    const testLink = `${window.location.origin}/test/${testId}`;
    navigator.clipboard.writeText(testLink);
    alert('Test link copied to clipboard!');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading test details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="text-red-600 text-xl mb-4">⚠️ Error</div>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={() => navigate('/recruiter/dashboard')}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <p className="text-gray-600 mb-4">Test not found</p>
            <button
              onClick={() => navigate('/recruiter/dashboard')}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Navbar />
      
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{test.title}</h1>
              <div className="flex items-center gap-4 text-gray-600">
                <span className={`px-3 py-1 rounded-full text-sm ${
                  test.type === 'technical' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                }`}>
                  {test.type}
                </span>
                <span>{test.questions?.length || 0} questions</span>
                <span>{test.durationMinutes} minutes</span>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={copyTestLink}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                📋 Copy Link
              </button>
              <button
                onClick={() => navigate('/recruiter/dashboard')}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Back to Dashboard
              </button>
            </div>
          </div>

          {test.description && (
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
              <p className="text-gray-700">{test.description}</p>
            </div>
          )}

          {/* Test Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-blue-600">{test.questions?.length || 0}</div>
              <div className="text-sm text-gray-600">Total Questions</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-green-600">{results.length}</div>
              <div className="text-sm text-gray-600">Submissions</div>
            </div>
            <div className="bg-purple-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-purple-600">{test.durationMinutes}</div>
              <div className="text-sm text-gray-600">Minutes</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-orange-600">
                {test.questions?.reduce((sum, q) => sum + (q.points || 1), 0) || 0}
              </div>
              <div className="text-sm text-gray-600">Total Points</div>
            </div>
          </div>
        </div>

        {/* Questions Section */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Questions</h2>
          
          {test.questions && test.questions.length > 0 ? (
            <div className="space-y-6">
              {test.questions.map((question, index) => (
                <div key={question._id || index} className="border border-gray-200 rounded-lg p-6">
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Question {index + 1}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        question.type === 'mcq' ? 'bg-blue-100 text-blue-800' :
                        question.type === 'code' ? 'bg-green-100 text-green-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {question.type.toUpperCase()}
                      </span>
                      <span className="text-sm text-gray-600">{question.points || 1} points</span>
                    </div>
                  </div>
                  
                  <p className="text-gray-800 mb-4 whitespace-pre-line">{question.q}</p>
                  
                  {question.type === 'mcq' && question.choices && (
                    <div className="space-y-2">
                      <h4 className="font-medium text-gray-700">Answer Choices:</h4>
                      <ul className="list-disc list-inside space-y-1">
                        {question.choices.map((choice, choiceIndex) => (
                          <li 
                            key={choiceIndex} 
                            className={`text-gray-700 ${
                              choice === question.correctAnswer ? 'font-semibold text-green-700' : ''
                            }`}
                          >
                            {choice}
                            {choice === question.correctAnswer && ' ✓ (Correct Answer)'}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {question.type !== 'mcq' && question.correctAnswer && (
                    <div className="mt-4">
                      <h4 className="font-medium text-gray-700">Expected Answer:</h4>
                      <p className="text-gray-600 bg-gray-50 p-3 rounded mt-2 whitespace-pre-line">
                        {question.correctAnswer}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <p>No questions found for this test.</p>
            </div>
          )}
        </div>

        {/* Results Section */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-6">Test Results</h2>
          
          {results.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Candidate
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Score
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Submitted At
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {results.map((result, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {result.candidateName || 'Anonymous'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {result.candidateEmail || 'No email'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {result.score || 0} / {result.totalPoints || 0}
                        </div>
                        <div className="text-sm text-gray-500">
                          {Math.round(((result.score || 0) / (result.totalPoints || 1)) * 100)}%
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {result.submittedAt ? new Date(result.submittedAt).toLocaleString() : 'Not submitted'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          result.status === 'completed' ? 'bg-green-100 text-green-800' :
                          result.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {result.status || 'pending'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <p className="text-lg">No submissions yet</p>
              <p className="text-sm mt-2">Share the test link with candidates to get started</p>
              <button
                onClick={copyTestLink}
                className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Copy Test Link
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestDetails;
