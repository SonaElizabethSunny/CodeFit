// frontend/src/components/Dashboard.jsx
import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchAPI } from '../api/api';
import { AuthContext } from '../context/AuthContext';
import Navbar from './Navbar';
import GitHubAnalysis from './GitHubAnalysis';
import CandidateMessages from './CandidateMessages';

const Dashboard = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applications, setApplications] = useState([]);
  const [view, setView] = useState('jobs'); // 'jobs', 'applications', 'github', or 'messages'
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();

  // Fetch jobs from backend
  const getJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAPI('/api/jobs', 'GET');
      setJobs(data || []);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch candidate's applications
  const getApplications = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAPI('/auth/candidate/applications', 'GET', null, token);
      const applicationsData = data.applications || data || [];
      setApplications(applicationsData);
    } catch (error) {
      console.error('Error fetching applications:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Always fetch applications for stats display
    getApplications();
    
    if (view === 'jobs') {
      getJobs();
    }
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleApply = (jobId) => {
    navigate(`/apply/${jobId}`);
  };

  const handleDeleteApplication = async (applicationId) => {
    if (!window.confirm('Are you sure you want to delete this application? This action cannot be undone.')) {
      return;
    }

    try {
      console.log('🗑️ Deleting application:', applicationId);
      
      // Check if this is a mock application ID
      if (applicationId.startsWith('mock')) {
        console.log('⚠️ Attempting to delete mock application, removing from UI only');
        setApplications(applications.filter(app => app._id !== applicationId));
        alert('Mock application removed from view.');
        return;
      }
      
      const response = await fetchAPI(`/auth/candidate/applications/${applicationId}`, 'DELETE', null, token);
      
      if (response.success) {
        // Remove the application from the local state
        setApplications(applications.filter(app => app._id !== applicationId));
        alert('Application deleted successfully!');
      } else {
        throw new Error(response.message || 'Failed to delete application');
      }
    } catch (error) {
      console.error('❌ Error deleting application:', error);
      
      // If it's a 404 error, the application might not exist anymore, so remove it from UI
      if (error.message.includes('404') || error.message.includes('not found')) {
        console.log('⚠️ Application not found on server, removing from UI');
        setApplications(applications.filter(app => app._id !== applicationId));
        alert('Application was already removed.');
        return;
      }
      
      alert('Failed to delete application: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      <Navbar />
      
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-purple-600 via-pink-600 to-orange-500 text-white overflow-hidden">
        {/* Animated Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
        </div>
        <div className="relative max-w-7xl mx-auto px-6 py-16">
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="inline-block px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full text-sm font-semibold mb-4">
                ✨ Welcome Back
              </div>
              <h1 className="text-5xl font-extrabold mb-3 bg-clip-text text-transparent bg-gradient-to-r from-white to-pink-100">
                Hey, {user?.name || 'Candidate'}!
              </h1>
              <p className="text-pink-100 text-xl">🚀 Your dream job awaits</p>
            </div>
            {user?.github && (
              <a 
                href={user.github} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="group px-8 py-4 bg-white text-purple-600 rounded-2xl hover:shadow-2xl transition-all font-bold flex items-center gap-2 hover:scale-105"
              >
                <span>🔗</span>
                <span>GitHub Profile</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </a>
            )}
          </div>
          
          {/* Stats Cards */}
          <div className="grid grid-cols-3 gap-6">
            <div className="group bg-white/20 backdrop-blur-md rounded-2xl p-8 border border-white/30 hover:bg-white/30 transition-all hover:scale-105 hover:shadow-2xl">
              <div className="text-6xl mb-2">💼</div>
              <div className="text-4xl font-black mb-2">{jobs.length}</div>
              <div className="text-pink-100 font-semibold">Open Positions</div>
            </div>
            <div className="group bg-white/20 backdrop-blur-md rounded-2xl p-8 border border-white/30 hover:bg-white/30 transition-all hover:scale-105 hover:shadow-2xl">
              <div className="text-6xl mb-2">📝</div>
              <div className="text-4xl font-black mb-2">{applications.length}</div>
              <div className="text-pink-100 font-semibold">Applications</div>
            </div>
            <div className="group bg-white/20 backdrop-blur-md rounded-2xl p-8 border border-white/30 hover:bg-white/30 transition-all hover:scale-105 hover:shadow-2xl">
              <div className="text-6xl mb-2">⭐</div>
              <div className="text-4xl font-black mb-2">
                {applications.filter(a => 
                  a.isShortlisted === true || 
                  a.currentStatus === 'Shortlisted' || 
                  a.status === 'Shortlisted' ||
                  a.currentStatus === 'Interview Scheduled'
                ).length}
              </div>
              <div className="text-pink-100 font-semibold">Shortlisted</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Tab Navigation */}
        <div className="bg-white rounded-3xl shadow-xl border-2 border-purple-100 mb-8 p-2">
          <nav className="flex gap-2">
            <button
              onClick={() => setView('jobs')}
              className={`flex-1 py-4 px-8 font-bold text-base rounded-2xl transition-all ${
                view === 'jobs'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg scale-105'
                  : 'text-gray-600 hover:bg-purple-50'
              }`}
            >
              🔍 Browse Jobs
            </button>
            <button
              onClick={() => setView('applications')}
              className={`flex-1 py-4 px-8 font-bold text-base rounded-2xl transition-all ${
                view === 'applications'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg scale-105'
                  : 'text-gray-600 hover:bg-purple-50'
              }`}
            >
              📋 My Applications
            </button>
            <button
              onClick={() => navigate('/candidate/tests')}
              className="flex-1 py-4 px-8 font-bold text-base rounded-2xl transition-all text-gray-600 hover:bg-purple-50"
            >
              📝 Available Tests
            </button>
            <button
              onClick={() => setView('github')}
              className={`flex-1 py-4 px-8 font-bold text-base rounded-2xl transition-all ${
                view === 'github'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg scale-105'
                  : 'text-gray-600 hover:bg-purple-50'
              }`}
            >
              🤖 AI Profile Analysis
            </button>
            <button
              onClick={() => setView('messages')}
              className={`flex-1 py-4 px-8 font-bold text-base rounded-2xl transition-all ${
                view === 'messages'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg scale-105'
                  : 'text-gray-600 hover:bg-purple-50'
              }`}
            >
              📧 Messages
            </button>
          </nav>
        </div>

        {error && (
          <div className="mb-8 p-6 bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-300 rounded-2xl shadow-lg">
            <div className="flex items-center gap-3">
              <span className="text-3xl">⚠️</span>
              <div>
                <span className="text-red-600 font-bold text-lg block">Oops!</span>
                <span className="text-red-700">{error}</span>
              </div>
            </div>
          </div>
        )}

        {view === 'github' ? (
          <GitHubAnalysis />
        ) : view === 'messages' ? (
          <CandidateMessages />
        ) : view === 'jobs' ? (
          <div>
            {loading ? (
              <div className="flex items-center justify-center py-32">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                  <p className="text-gray-600 font-medium">Loading positions...</p>
                </div>
              </div>
            ) : jobs.length === 0 ? (
              <div className="text-center py-32 bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl border-4 border-dashed border-purple-200 shadow-xl">
                <div className="text-8xl mb-6 animate-bounce">💼</div>
                <p className="text-gray-800 text-2xl font-bold mb-2">No positions available</p>
                <p className="text-gray-600 text-lg">Check back soon for exciting opportunities!</p>
              </div>
            ) : (
              <div className="grid gap-8">
                {jobs.map((job) => (
                  <div key={job._id} className="group bg-white border-2 border-purple-100 rounded-3xl hover:border-purple-400 hover:shadow-2xl transition-all duration-300 overflow-hidden hover:scale-[1.02]">
                    <div className="bg-gradient-to-r from-purple-100 via-pink-100 to-orange-100 px-8 py-6 border-b-2 border-purple-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-3xl font-black text-gray-900 mb-3">{job.title}</h3>
                          <div className="flex items-center gap-3">
                            <span className="px-4 py-2 bg-white rounded-full text-sm font-bold text-gray-800 shadow-md">
                              📍 {job.location || 'Remote'}
                            </span>
                            <span className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full text-sm font-bold shadow-lg">
                              ⭐ {job.type || 'Fresher'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-8">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-gray-700 text-lg leading-relaxed mb-8">
                            {job.description?.slice(0, 200)}{job.description?.length > 200 ? '...' : ''}
                          </p>
                          
                          {job.requiredSkills && job.requiredSkills.length > 0 && (
                            <div className="mb-8">
                              <p className="text-base font-black text-gray-800 mb-4 flex items-center gap-2">
                                <span className="text-2xl">💡</span>
                                <span>Required Skills</span>
                              </p>
                              <div className="flex flex-wrap gap-3">
                                {job.requiredSkills.map((skill, idx) => (
                                  <span key={idx} className="px-5 py-2.5 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-800 text-sm rounded-xl font-bold border-2 border-purple-300 hover:scale-110 transition-transform">
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {job.eligibility && (
                            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-500 px-6 py-4 rounded-r-2xl shadow-md">
                              <p className="text-base"><span className="font-black text-amber-900">✓ Eligibility:</span> <span className="text-amber-800 font-semibold">{job.eligibility}</span></p>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex justify-center ml-8">
                          <button 
                            onClick={() => navigate(`/jobs/${job._id}`)} 
                            className="px-8 py-4 bg-gradient-to-r from-purple-600 via-pink-600 to-orange-500 text-white rounded-2xl font-black hover:shadow-2xl hover:scale-110 transition-all whitespace-nowrap relative overflow-hidden group"
                          >
                            <span className="relative z-10">📄 View Details</span>
                            <div className="absolute inset-0 bg-gradient-to-r from-pink-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            {loading ? (
              <div className="flex items-center justify-center py-32">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                  <p className="text-gray-600 font-medium">Loading applications...</p>
                </div>
              </div>
            ) : applications.length === 0 ? (
              <div className="text-center py-32 bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl border-4 border-dashed border-purple-200 shadow-xl">
                <div className="text-8xl mb-6 animate-bounce">📝</div>
                <p className="text-gray-800 text-2xl font-bold mb-3">No applications yet</p>
                <p className="text-gray-600 text-lg mb-10">Start applying to positions that match your skills</p>
                <button 
                  onClick={() => setView('jobs')} 
                  className="px-10 py-5 bg-gradient-to-r from-purple-600 via-pink-600 to-orange-500 text-white rounded-2xl font-black text-lg hover:shadow-2xl hover:scale-110 transition-all"
                >
                  🔍 Browse Positions
                </button>
              </div>
            ) : (
              <div className="grid gap-8">
                {applications.map((app) => {
                  const statusConfig = {
                    'Accepted': { bg: 'bg-gradient-to-r from-emerald-500 to-green-500', text: 'text-white', icon: '✓', label: 'Accepted' },
                    'Rejected': { bg: 'bg-gradient-to-r from-red-500 to-pink-500', text: 'text-white', icon: '✗', label: 'Rejected' },
                    'Pending': { bg: 'bg-gradient-to-r from-amber-500 to-orange-500', text: 'text-white', icon: '⏱', label: 'Pending' },
                    'Under Review': { bg: 'bg-gradient-to-r from-blue-500 to-purple-500', text: 'text-white', icon: '👁', label: 'Under Review' },
                    'Shortlisted': { bg: 'bg-gradient-to-r from-green-500 to-emerald-500', text: 'text-white', icon: '⭐', label: 'Shortlisted' },
                    'Interview Scheduled': { bg: 'bg-gradient-to-r from-purple-500 to-indigo-500', text: 'text-white', icon: '🎯', label: 'Interview Scheduled' },
                    'In Review': { bg: 'bg-gradient-to-r from-blue-500 to-purple-500', text: 'text-white', icon: '👁', label: 'In Review' }
                  };
                  const status = app.currentStatus || app.status || 'Pending';
                  const config = statusConfig[status] || statusConfig['Pending'];
                  
                  return (
                    <div key={app._id} className="group bg-white border-2 border-purple-100 rounded-3xl hover:border-purple-400 hover:shadow-2xl transition-all duration-300 overflow-hidden hover:scale-[1.02]">
                      <div className="bg-gradient-to-r from-purple-100 via-pink-100 to-orange-100 px-8 py-6 border-b-2 border-purple-200">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-3xl font-black text-gray-900 mb-3">{app.jobDetails?.title || app.jobId?.title || 'Job Title'}</h3>
                            <div className="flex items-center gap-3">
                              <span className="px-4 py-2 bg-white rounded-full text-sm font-bold text-gray-800 shadow-md">
                                🏢 {app.jobDetails?.companyName || 'Company'}
                              </span>
                              <span className="px-4 py-2 bg-white rounded-full text-sm font-bold text-gray-800 shadow-md">
                                📍 {app.jobDetails?.location || app.jobId?.location || 'Remote'}
                              </span>
                              <span className="px-4 py-2 bg-white rounded-full text-sm font-bold text-gray-700 shadow-md">
                                📅 {new Date(app.appliedDate || app.appliedAt || app.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-2">
                            <div className={`px-6 py-3 ${config.bg} ${config.text} rounded-2xl font-black text-base shadow-xl`}>
                              {config.icon} {config.label}
                            </div>
                            {app.isShortlisted && (
                              <div className="px-4 py-2 bg-gradient-to-r from-yellow-400 to-orange-400 text-white rounded-xl font-bold text-sm shadow-lg">
                                ⭐ Shortlisted
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="p-8">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            {app.currentStage && (
                              <div className="mb-6 inline-flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-blue-50 to-purple-50 text-purple-700 rounded-2xl font-bold border-2 border-purple-200 shadow-md">
                                <span className="text-2xl">🎯</span>
                                <span>Stage: {app.currentStage}</span>
                              </div>
                            )}
                            {app.job?.description && (
                              <p className="text-gray-700 text-lg leading-relaxed">
                                {app.job.description.slice(0, 180)}{app.job.description.length > 180 ? '...' : ''}
                              </p>
                            )}
                          </div>
                          
                          <div className="ml-8 flex flex-col gap-3">
                            <button 
                              onClick={() => navigate(`/jobs/${app.job?._id}`)} 
                              className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-black hover:shadow-2xl hover:scale-110 transition-all whitespace-nowrap"
                            >
                              📄 View Details
                            </button>
                            <button 
                              onClick={() => handleDeleteApplication(app._id)}
                              className="px-8 py-4 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-2xl font-black hover:shadow-2xl hover:scale-110 transition-all whitespace-nowrap"
                            >
                              🗑️ Delete Application
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
