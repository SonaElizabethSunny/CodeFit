import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import fetchAPI from '../utils/fetchAPI';

const CandidateTestDashboard = () => {
  const [assignedTests, setAssignedTests] = useState([]);
  const [completedTests, setCompletedTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [availableResponse, historyResponse] = await Promise.all([
        fetchAPI('/api/tests/candidate/available'),
        fetchAPI('/api/tests/candidate/history')
      ]);

      if (availableResponse.success) {
        setAssignedTests(availableResponse.data);
      } else {
        toast.error(availableResponse.message || 'Failed to fetch assigned tests');
      }

      if (historyResponse.success) {
        setCompletedTests(historyResponse.data || []);
      }
    } catch (error) {
      console.error('Fetch dashboard data error:', error);
      toast.error('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'assigned':
        return 'bg-blue-100 text-blue-800';
      case 'started':
        return 'bg-yellow-100 text-yellow-800';
      case 'submitted':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'assigned':
        return 'Not Started';
      case 'started':
        return 'In Progress';
      case 'submitted':
        return 'Completed';
      default:
        return status;
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const startTest = (testId) => {
    navigate(`/candidate/test/${testId}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg">Loading your tests...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">My Tests</h1>
          <p className="text-gray-600">Complete your assigned technical assessments</p>
        </div>

        {assignedTests.length === 0 && completedTests.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <div className="text-gray-400 mb-4">
              <svg className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No tests assigned</h3>
            <p className="text-gray-500">You don't have any tests assigned to you at the moment.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {assignedTests.length > 0 && (
              <div className="grid gap-6">
                <h2 className="text-lg font-semibold text-gray-700">Upcoming Tests</h2>
                {assignedTests.map((test) => (
              <div key={test._id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h2 className="text-xl font-semibold text-gray-800 mb-2">{test.title}</h2>
                    <p className="text-gray-600 mb-3">{test.description}</p>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-500 mb-4">
                      <div className="flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {test.duration} minutes
                      </div>
                      <div className="flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {test.totalMarks} points
                      </div>
                      <div className="flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {test.questionsCount + test.codingQuestionsCount} questions
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(test.status)}`}>
                          {getStatusText(test.status)}
                        </span>
                        {test.score !== undefined && (
                          <span className="text-sm text-gray-600">
                            Score: {test.score}%
                          </span>
                        )}
                      </div>
                      
                      <div className="text-sm text-gray-500">
                        Assigned: {formatDate(test.assignedAt)}
                      </div>
                    </div>
                  </div>

                  <div className="ml-6 flex flex-col items-end space-y-2">
                    {test.recruiter && (
                      <div className="text-sm text-gray-600 text-right">
                        <div className="font-medium">{test.recruiter.name}</div>
                        <div className="text-xs">{test.recruiter.companyName}</div>
                      </div>
                    )}
                    
                    {test.status === 'submitted' ? (
                      <button
                        disabled
                        className="px-4 py-2 bg-gray-100 text-gray-500 rounded-md cursor-not-allowed"
                      >
                        Completed
                      </button>
                    ) : (
                      <button
                        onClick={() => startTest(test._id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                      >
                        {test.status === 'started' ? 'Continue Test' : 'Start Test'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Test breakdown */}
                <div className="border-t pt-4 mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    {test.questionsCount > 0 && (
                      <div className="flex items-center text-gray-600">
                        <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                        {test.questionsCount} Aptitude Questions
                      </div>
                    )}
                    {test.codingQuestionsCount > 0 && (
                      <div className="flex items-center text-gray-600">
                        <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                        {test.codingQuestionsCount} Coding Questions
                      </div>
                    )}
                  </div>
                </div>

                {/* Instructions preview */}
                {test.instructions && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-md">
                    <h4 className="text-sm font-medium text-gray-700 mb-1">Instructions:</h4>
                    <p className="text-sm text-gray-600">{test.instructions}</p>
                  </div>
                )}
              </div>
                ))}
              </div>
            )}

            {completedTests.length > 0 && (
              <div className="grid gap-6">
                <h2 className="text-lg font-semibold text-gray-700">Completed Tests</h2>
                {completedTests.map((submission) => (
                  <div key={submission._id} className="bg-white rounded-lg border border-green-200 p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-gray-800">{submission.title || 'Test Completed'}</h3>
                        <p className="text-sm text-gray-500 mt-1">
                          {submission.jobTitle && <span className="font-medium">{submission.jobTitle}</span>}
                          {submission.companyName && <span className="text-gray-400"> • {submission.companyName}</span>}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          Submitted on {submission.submittedAt ? new Date(submission.submittedAt).toLocaleString() : 'N/A'}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        {submission.status === 'passed' ? '✓ Passed' : 'Completed'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-gray-500 text-xs mb-1">Score</p>
                        <p className="text-xl font-bold text-gray-900">{submission.earnedMarks || 0}/{submission.totalMarks || 0}</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-gray-500 text-xs mb-1">Percentage</p>
                        <p className="text-xl font-bold text-gray-900">
                          {submission.percentage ? `${Math.round(submission.percentage)}%` : 'N/A'}
                        </p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-gray-500 text-xs mb-1">Type</p>
                        <p className="text-lg font-semibold text-gray-900 capitalize">{submission.type || 'Aptitude'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CandidateTestDashboard;
