import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';
import Navbar from './Navbar';

const CandidateTestList = () => {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();

  // Fetch available tests for candidates
  const fetchTests = async () => {
    try {
      setLoading(true);
      const response = await fetchAPI('/api/tests/candidate/available', 'GET', null, token);
      if (response.success) {
        setTests(response.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch tests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
    
    // Refresh every minute to update countdown timers and status
    const interval = setInterval(fetchTests, 60000);
    return () => clearInterval(interval);
  }, []);

  // Format time remaining
  const formatTimeRemaining = (milliseconds) => {
    if (milliseconds <= 0) return 'Time expired';
    
    const days = Math.floor(milliseconds / (1000 * 60 * 60 * 24));
    const hours = Math.floor((milliseconds % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  // Get countdown until test starts
  const getCountdownUntilStart = (startDateTime) => {
    const now = new Date();
    const start = new Date(startDateTime);
    const timeDiff = start.getTime() - now.getTime();
    
    if (timeDiff <= 0) return null;
    return formatTimeRemaining(timeDiff);
  };

  // Get time remaining in test
  const getTimeRemainingInTest = (endDateTime) => {
    const now = new Date();
    const end = new Date(endDateTime);
    const timeDiff = end.getTime() - now.getTime();
    
    if (timeDiff <= 0) return null;
    return formatTimeRemaining(timeDiff);
  };

  // Determine test status and button state
  const getTestStatus = (test) => {
    const now = new Date();
    const startTime = new Date(test.startDateTime);
    const endTime = new Date(test.endDateTime);
    
    if (now < startTime) {
      return {
        status: 'upcoming',
        statusText: 'Upcoming',
        statusColor: 'bg-yellow-100 text-yellow-800',
        canStart: false,
        buttonText: 'Not Started Yet',
        buttonClass: 'bg-gray-400 text-white cursor-not-allowed',
        countdown: getCountdownUntilStart(test.startDateTime)
      };
    } else if (now >= startTime && now <= endTime) {
      return {
        status: 'live',
        statusText: 'Live',
        statusColor: 'bg-green-100 text-green-800',
        canStart: true,
        buttonText: 'Start Test',
        buttonClass: 'bg-green-600 text-white hover:bg-green-700',
        timeRemaining: getTimeRemainingInTest(test.endDateTime)
      };
    } else {
      return {
        status: 'completed',
        statusText: 'Completed',
        statusColor: 'bg-red-100 text-red-800',
        canStart: false,
        buttonText: 'Test Closed',
        buttonClass: 'bg-gray-400 text-white cursor-not-allowed'
      };
    }
  };

  const handleStartTest = (test) => {
    // Check if this is from the /api/coding-tests endpoint (has questions array with testCases)
    // or from /api/tests endpoint (regular aptitude test)
    // For now, we'll use a simple heuristic: if fetched from availableCodingTests, it has currentStatus
    // Otherwise check if test has a questions array with coding-specific fields
    
    // Route to coding test interface if it's a technical/coding test
    if (test.type === 'technical') {
      navigate(`/candidate/coding-test/${test._id}`);
      return;
    }
    
    // Route to regular test interface for aptitude tests
    navigate(`/candidate/test/${test._id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading tests...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="py-8">
        <div className="max-w-6xl mx-auto px-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Available Tests</h1>
            <p className="text-gray-600">View and take aptitude tests for jobs you've applied to</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              {error}
            </div>
          )}

          {tests.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-8 text-center">
              <div className="text-gray-500">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-4 text-lg font-medium text-gray-900">No tests available</h3>
                <p className="mt-2 text-gray-500">There are currently no tests scheduled for jobs you've applied to.</p>
                <p className="mt-1 text-sm text-gray-400">Apply to jobs to see their aptitude tests here.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tests.map(test => {
                const testStatus = getTestStatus(test);
                
                return (
                  <div key={test._id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                    <div className="p-6">
                      {/* Header with status badges */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1 pr-4">
                          <h3 className="text-xl font-semibold text-gray-900">{test.title}</h3>
                          {test.jobId && (
                            <div className="mt-2">
                              <span className="text-sm text-blue-600 font-medium">
                                For: {test.jobId.title}
                              </span>
                              {test.jobId.company?.name && (
                                <span className="text-sm text-gray-500 ml-2">
                                  at {test.jobId.company.name}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          <span className={`px-3 py-1 text-xs font-medium rounded-full ${testStatus.statusColor}`}>
                            {testStatus.statusText}
                          </span>
                          <span className="px-3 py-1 text-xs bg-indigo-100 text-indigo-800 rounded-full">
                            {test.type?.toUpperCase() || 'APTITUDE'}
                          </span>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                        {test.description || 'No description provided'}
                      </p>

                      {/* Test Details */}
                      <div className="space-y-3 mb-6">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">Duration:</span>
                          <span className="font-medium">{test.totalTimeMinutes} minutes</span>
                        </div>
                        
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">Questions:</span>
                          <span className="font-medium">{test.questions?.length || 0}</span>
                        </div>

                        {/* Scheduling Information */}
                        <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-500">Start Time:</span>
                            <span className="font-medium text-gray-700">
                              {new Date(test.startDateTime).toLocaleDateString()} at{' '}
                              {new Date(test.startDateTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </span>
                          </div>
                          
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-500">End Time:</span>
                            <span className="font-medium text-gray-700">
                              {new Date(test.endDateTime).toLocaleDateString()} at{' '}
                              {new Date(test.endDateTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </span>
                          </div>
                        </div>

                        {/* Countdown/Timer Display */}
                        {testStatus.countdown && (
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                            <div className="flex items-center justify-between">
                              <span className="text-yellow-800 text-sm font-medium">Starts in:</span>
                              <span className="text-yellow-900 font-bold">{testStatus.countdown}</span>
                            </div>
                          </div>
                        )}

                        {testStatus.timeRemaining && (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                            <div className="flex items-center justify-between">
                              <span className="text-green-800 text-sm font-medium">Time remaining:</span>
                              <span className="text-green-900 font-bold">{testStatus.timeRemaining}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => testStatus.canStart && handleStartTest(test)}
                        disabled={!testStatus.canStart}
                        className={`w-full py-3 px-4 rounded-lg font-medium transition-colors ${testStatus.buttonClass}`}
                      >
                        {testStatus.buttonText}
                      </button>

                      {/* Additional Info for Upcoming Tests */}
                      {testStatus.status === 'upcoming' && (
                        <p className="mt-3 text-xs text-gray-500 text-center">
                          You can view test details but cannot start until the scheduled time
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CandidateTestList;
