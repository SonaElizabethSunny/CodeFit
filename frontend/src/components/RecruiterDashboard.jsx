// src/components/RecruiterDashboard.jsx
import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI, BASE_URL } from '../api/api';
import Navbar from './Navbar';
import GitHubShortlistDisplay from './GitHubShortlistDisplay';
import CompanyProfile from './CompanyProfile';
import SendMessageModal from './SendMessageModal';

export default function RecruiterDashboard() {
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [shortlisting, setShortlisting] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('jobs');
  const [tests, setTests] = useState([]);
  const [showShortlist, setShowShortlist] = useState(false);
  const [shortlistData, setShortlistData] = useState(null);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [deletingJob, setDeletingJob] = useState(null);
  const [jobForm, setJobForm] = useState({
    title: '',
    companyName: '',
    location: '',
    description: '',
    eligibility: '',
    requiredSkills: '',
    experienceLevel: 'Entry Level',
    type: 'Full-time',
    applicationQuestions: ''
  });

  const { token, user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetchJobs();
    fetchTests();
    // Auto-refresh every 30 seconds to catch new applications
    const interval = setInterval(() => {
      if (selectedJob) {
        openJob(selectedJob);
      }
      fetchJobs(); // This will update the analytics
    }, 30000);
    
    return () => clearInterval(interval);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchJobs() {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAPI('/api/jobs/recruiter/my-jobs', 'GET', null, token);
      setJobs(data || []);
    } catch (err) {
  }
}

  const fetchTests = async () => {
    try {
      const response = await fetchAPI('/api/tests/recruiter/my-tests', 'GET', null, token);
      if (response.success) {
        setTests(response.data);
      }
    } catch (err) {
      console.error('Error fetching tests:', err);
    }
  };

  async function handleCreateJob(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const jobData = {
        ...jobForm,
        requiredSkills: jobForm.requiredSkills.split(',').map(s => s.trim()).filter(Boolean),
        applicationQuestions: jobForm.applicationQuestions.split('\n').filter(Boolean)
      };
      const data = await fetchAPI('/api/jobs', 'POST', jobData, token);
      setJobs([data, ...jobs]);
      // setShowJobForm(false); // Removed job form functionality
      setJobForm({
        title: '',
        companyName: '',
        location: '',
        description: '',
        eligibility: '',
        requiredSkills: '',
        experienceLevel: 'Entry Level',
        type: 'Full-time',
        applicationQuestions: ''
      });
    } catch (err) {
      setError(err.message || 'Failed to create job');
    } finally {
      setLoading(false);
    }
  }

  const fetchTestResults = async (candidateId, jobId) => {
    try {
      const response = await fetchAPI(
        `/api/test-results?candidateId=${candidateId}&jobId=${jobId}`, 
        'GET', 
        null, 
        token
      );
      return Array.isArray(response) ? response : (response.data || []);
    } catch (err) {
      console.error('Error fetching test results:', err);
      return [];
    }
  };

  async function openJob(job) {
    setSelectedJob(job);
    setCandidates([]);
    setError('');
    setLoading(true);
    try {
      console.log('Fetching applicants for job:', job._id);
      console.log('Using token:', token ? 'Token present' : 'No token');
      
      const data = await fetchAPI(`/api/jobs/${job._id}/applicants`, 'GET', null, token);
      console.log('Applicants response:', data);
      
      // Handle different response formats
      let candidatesData = [];
      if (Array.isArray(data)) {
        candidatesData = data;
      } else if (data.applications) {
        candidatesData = data.applications;
      } else if (data.data) {
        candidatesData = data.data;
      }
      
      // Fetch test results for each candidate
      const candidatesWithResults = await Promise.all(
        candidatesData.map(async (candidate) => {
          const candidateId = candidate.candidate?._id || candidate._id;
          const testResults = await fetchTestResults(candidateId, job._id);
          return {
            ...candidate,
            testResults
          };
        })
      );
      
      setCandidates(candidatesWithResults);
      console.log('Candidates with test results:', candidatesWithResults);
    } catch (err) {
      console.error('Error fetching applicants:', err);
      setError(err.message || 'No applications yet');
      setCandidates([]);
    } finally {
      setLoading(false);
    }
  }

  async function runGithubShortlist() {
    if (!selectedJob) return;
    setShortlisting(true);
    setError('');
    
    try {
      console.log('🚀 Starting AI-powered GitHub shortlist for job:', selectedJob._id);
      console.log('🔑 Using token:', token ? 'Token present' : 'No token');
      console.log('📍 API URL:', `${BASE_URL}/api/jobs/${selectedJob._id}/github-shortlist`);
      
      const res = await fetch(`${BASE_URL}/api/jobs/${selectedJob._id}/github-shortlist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ 
          minimumScore: 60
        }),
      });
      
      console.log('📊 Response status:', res.status);
      console.log('📊 Response headers:', res.headers);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.log('❌ Error response text:', errorText);
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || 'Unknown error' };
        }
        
        throw new Error(errorData.message || `HTTP ${res.status}: ${errorText}`);
      }
      
      const data = await res.json();
      console.log('✅ AI shortlist completed:', data);
      
      if (data.success) {
        // Store shortlist data and show results
        setShortlistData(data.data);
        setShowShortlist(true);
        
        // Update candidates list with shortlist indicators
        const shortlistedEmails = new Set(data.data.shortlist.map(s => s.email));
        setCandidates(prev =>
          prev.map(c => ({ 
            ...c, 
            _aiShortlisted: shortlistedEmails.has(c.candidate?.email || c.email),
            _aiScore: data.data.shortlist.find(s => s.email === (c.candidate?.email || c.email))?.score
          }))
        );
        
        // Show success message
        alert(`🤖 AI Analysis Complete!\n\nAnalyzed: ${data.data.analyzedCandidates} candidates\nShortlisted: ${data.data.shortlistedCount} candidates\nProcessing time: ${Math.round(data.data.processingTime / 1000)}s`);
      } else {
        throw new Error(data.message || 'Shortlisting failed');
      }
    } catch (err) {
      console.error('❌ GitHub shortlist error:', err);
      setError(`AI Shortlisting failed: ${err.message}`);
      alert(`❌ AI Shortlisting Failed\n\n${err.message}\n\nPlease check:\n- Candidates have GitHub profiles\n- OpenAI API is configured\n- Network connection is stable`);
    } finally {
      setShortlisting(false);
    }
  }

  async function deleteJob(jobId) {
    if (!window.confirm('Are you sure you want to delete this job? This will also remove all applications and cannot be undone.')) {
      return;
    }

    setDeletingJob(jobId);
    try {
      await fetchAPI(`/api/jobs/${jobId}`, 'DELETE', null, token);
      
      // Remove job from list
      setJobs(jobs.filter(job => job._id !== jobId));
      
      // Clear selected job if it was the deleted one
      if (selectedJob && selectedJob._id === jobId) {
        setSelectedJob(null);
        setCandidates([]);
      }
      
      alert('Job deleted successfully!');
    } catch (err) {
      console.error('Delete job error:', err);
      alert('Failed to delete job: ' + err.message);
    } finally {
      setDeletingJob(null);
    }
  }

  async function deleteTest(testId) {
    console.log('🗑️ Attempting to delete test:', testId);
    
    if (!window.confirm('Are you sure you want to delete this test? This action cannot be undone.')) {
      return;
    }

    try {
      console.log('Making DELETE request to:', `/api/tests/${testId}`);
      const response = await fetchAPI(`/api/tests/${testId}`, 'DELETE', null, token);
      console.log('Delete response:', response);
      
      setTests(tests.filter(test => test._id !== testId));
      alert('Test deleted successfully!');
    } catch (err) {
      console.error('Delete test error:', err);
      alert('Failed to delete test: ' + err.message);
    }
  }

  async function toggleManualShortlist(candidateId, value) {
    try {
      console.log(`🎯 Updating shortlist for candidate ${candidateId} to ${value}`);
      
      const response = await fetchAPI(`/auth/recruiter/candidates/${candidateId}/shortlist`, 'PATCH', { shortlisted: value }, token);
      
      if (response.success) {
        setCandidates(prev => prev.map(c => c.candidate._id === candidateId ? { ...c, shortlisted: value } : c));
        console.log(`✅ Shortlist status updated successfully`);
      }
    } catch (err) {
      console.error('Shortlist update error:', err);
      setError(err.message || 'Failed to update shortlist status');
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="p-6 max-w-6xl mx-auto">
      <header className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Recruiter Dashboard</h1>
          <p className="text-sm text-gray-600">Welcome, {user?.name || 'Recruiter'}</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => navigate('/recruiter/create-test')}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          >
            📋 Create Aptitude Test
          </button>
          <button 
            onClick={() => navigate('/recruiter/create-technical-test')}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            💻 Create Technical Test
          </button>
          <button onClick={fetchJobs} className="btn-outline">Refresh</button>
          <button onClick={() => { localStorage.clear(); window.location.href = '/login'; }} className="btn-outline">Sign out</button>
        </div>
      </header>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded">{error}</div>}

      {/* Tab Navigation */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('jobs')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'jobs'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              My Jobs ({jobs.length})
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'analytics'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => {
                setActiveTab('tests');
                fetchTests();
              }}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'tests'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Tests ({tests.length})
            </button>
            <button
              onClick={() => setActiveTab('company')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'company'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Company Profile
            </button>
          </nav>
        </div>
      </div>

      {false && (
        <div className="mb-6 p-6 border rounded-lg bg-white shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Post a New Job</h2>
          <form onSubmit={handleCreateJob} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Job Title *</label>
              <input
                type="text"
                value={jobForm.title}
                onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                className="w-full p-2 border rounded"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Company Name *</label>
              <input
                type="text"
                value={jobForm.companyName}
                onChange={(e) => setJobForm({ ...jobForm, companyName: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="e.g., Tech Corp, Startup Inc."
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Location</label>
              <input
                type="text"
                value={jobForm.location}
                onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="e.g., Remote, New York, etc."
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description *</label>
              <textarea
                value={jobForm.description}
                onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                className="w-full p-2 border rounded"
                rows="4"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Eligibility</label>
              <input
                type="text"
                value={jobForm.eligibility}
                onChange={(e) => setJobForm({ ...jobForm, eligibility: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="e.g., Bachelor's degree in CS"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Required Skills (comma-separated)</label>
              <input
                type="text"
                value={jobForm.requiredSkills}
                onChange={(e) => setJobForm({ ...jobForm, requiredSkills: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="e.g., JavaScript, React, Node.js"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Experience Level</label>
              <select
                value={jobForm.experienceLevel}
                onChange={(e) => setJobForm({ ...jobForm, experienceLevel: e.target.value })}
                className="w-full p-2 border rounded"
              >
                <option value="Entry Level">Entry Level</option>
                <option value="Mid Level">Mid Level</option>
                <option value="Senior Level">Senior Level</option>
                <option value="Lead Level">Lead Level</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Job Type</label>
              <select
                value={jobForm.type}
                onChange={(e) => setJobForm({ ...jobForm, type: e.target.value })}
                className="w-full p-2 border rounded"
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Application Questions (one per line)</label>
              <textarea
                value={jobForm.applicationQuestions}
                onChange={(e) => setJobForm({ ...jobForm, applicationQuestions: e.target.value })}
                className="w-full p-2 border rounded"
                rows="3"
                placeholder="Why do you want to join our company?\nDescribe your relevant experience."
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn" disabled={loading}>
                {loading ? 'Creating...' : 'Create Job'}
              </button>
              <button type="button" onClick={() => {}} className="btn-outline">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'jobs' && (
        <div className="grid grid-cols-3 gap-6">
        <aside className="col-span-1 border rounded p-4 h-[60vh] overflow-auto bg-white shadow-sm">
          <h2 className="font-medium mb-3">Your Posted Jobs ({jobs.length})</h2>
          {loading && jobs.length === 0 ? (
            <div className="text-gray-500">Loading jobs...</div>
          ) : jobs.length === 0 ? (
            <div className="text-gray-500">No jobs posted yet. Click "Post New Job" to get started.</div>
          ) : (
            <ul className="space-y-3">
              {jobs.map(job => (
                <li key={job._id} className={`p-3 rounded border hover:bg-gray-50 transition ${selectedJob && selectedJob._id === job._id ? 'bg-blue-50 border-blue-300' : ''}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1 cursor-pointer" onClick={() => openJob(job)}>
                      <div className="font-semibold">{job.title}</div>
                      <div className="text-sm text-gray-600">{job.location || 'Remote'}</div>
                      <div className="text-xs text-gray-500 mt-1">{job.type || 'Fresher'}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {job.applicants?.length || 0} applications
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteJob(job._id);
                      }}
                      disabled={deletingJob === job._id}
                      className="ml-2 px-2 py-1 text-red-600 hover:bg-red-50 rounded text-sm disabled:opacity-50"
                      title="Delete job"
                    >
                      {deletingJob === job._id ? '⏳' : '🗑️'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <main className="col-span-2 border rounded p-4 h-[60vh] overflow-auto bg-white shadow-sm">
          {!selectedJob ? (
            <div className="text-center text-gray-500 mt-20">
              <p className="text-lg">Select a job from the left to view applications</p>
              <p className="text-sm mt-2">You can also run GitHub shortlisting and manage candidates</p>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between mb-4 pb-4 border-b">
                <div>
                  <h3 className="text-xl font-semibold">{selectedJob.title}</h3>
                  <p className="text-sm text-gray-600 mt-1">{selectedJob.location || 'Remote'} • {selectedJob.type || 'Fresher'}</p>
                  <p className="text-sm text-gray-600 mt-2">{selectedJob.description?.slice(0, 160)}{selectedJob.description?.length > 160 ? '...' : ''}</p>
                  {selectedJob.requiredSkills && selectedJob.requiredSkills.length > 0 && (
                    <div className="mt-2">
                      <span className="text-xs font-medium">Skills: </span>
                      {selectedJob.requiredSkills.map((skill, idx) => (
                        <span key={idx} className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-1">{skill}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button 
                    className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-2 rounded hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 flex items-center space-x-2" 
                    onClick={runGithubShortlist} 
                    disabled={shortlisting}
                  >
                    <span>🤖</span>
                    <span>{shortlisting ? 'AI Analyzing...' : 'Run AI GitHub Shortlist'}</span>
                  </button>
                  {shortlistData && (
                    <button 
                      className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex items-center space-x-2"
                      onClick={() => setShowShortlist(true)}
                    >
                      <span>📊</span>
                      <span>View AI Results</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium">Applications ({candidates.length})</h4>
                {candidates.length === 0 ? (
                  <div className="text-gray-500 text-center py-8">No candidates have applied yet.</div>
                ) : (
                  <ul className="space-y-3">
                    {candidates.map((c) => {
                      const latestResult = c.testResults?.[0];
                      const hasTechnical = latestResult && latestResult.type === 'technical';
                      const displayTechnicalScore = hasTechnical ? latestResult.score : c.technicalScore;
                      const displayTechnicalMax = hasTechnical ? latestResult.maxScore : c.technicalMaxScore;
                      const displayTechnicalPercent = hasTechnical
                        ? latestResult.percentage
                        : displayTechnicalMax
                          ? Math.round((displayTechnicalScore / (displayTechnicalMax || 1)) * 100)
                          : null;
                      const badgeStatus = latestResult?.status;

                      return (
                        <li
                          key={c._id}
                          className="p-4 border rounded flex items-start justify-between hover:bg-gray-50"
                        >
                          <div>
                            <div className="font-semibold">
                              {c.candidate?.name || c.name || c.email}
                            </div>
                            <div className="text-sm text-gray-600">
                              Applied: {new Date(c.appliedAt || c.createdAt || Date.now()).toLocaleDateString()}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">
                              Status: <span className="font-medium">{c.status || 'Pending'}</span>
                            </div>

                            {(displayTechnicalScore != null || c.aptitudeScore != null || latestResult) && (
                              <div className="mt-2 space-y-1 text-sm text-gray-700">
                                {hasTechnical && latestResult && (
                                  <div>
                                    <span className="font-medium text-blue-700">Technical:</span>{' '}
                                    {badgeStatus === 'passed' ? (
                                      <span className="text-green-600 font-semibold">✅ Passed</span>
                                    ) : badgeStatus === 'failed' ? (
                                      <span className="text-red-600 font-semibold">❌ Failed</span>
                                    ) : (
                                      <span className="text-yellow-600 font-semibold">⏳ In Progress</span>
                                    )}
                                  </div>
                                )}
                                {c.aptitudeScore != null && (
                                  <div>
                                    <span className="font-medium text-purple-700">Aptitude:</span>{' '}
                                    {c.aptitudeScore}
                                    {c.aptitudeMaxScore != null ? ` / ${c.aptitudeMaxScore}` : ''}
                                    {c.aptitudeMaxScore != null && (
                                      <span className="text-xs text-gray-500 ml-2">
                                        ({Math.round((c.aptitudeScore / (c.aptitudeMaxScore || 1)) * 100)}%)
                                      </span>
                                    )}
                                  </div>
                                )}
                                {latestResult && latestResult.type !== 'technical' && latestResult.type !== 'aptitude' && (
                                  <div>
                                    <span className="font-medium text-indigo-700">
                                      {latestResult.type?.toUpperCase() || 'Test'}:
                                    </span>{' '}
                                    {latestResult.score}
                                    {latestResult.maxScore != null ? ` / ${latestResult.maxScore}` : ''}
                                    {latestResult.percentage != null && (
                                      <span className="text-xs text-gray-500 ml-2">
                                        ({latestResult.percentage}%)
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="mt-2 text-sm">
                              {c.candidate?.github && (
                                <a
                                  href={c.candidate.github}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-blue-600 underline"
                                >
                                  GitHub
                                </a>
                              )}
                              {c.candidate?.linkedin && (
                                <a
                                  href={c.candidate.linkedin}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="ml-3 text-blue-600 underline"
                                >
                                  LinkedIn
                                </a>
                              )}

                              {latestResult && (
                                <div className="mt-2">
                                  <span
                                    className={`px-2 py-1 text-xs rounded-full ${
                                      badgeStatus === 'passed'
                                        ? 'bg-green-100 text-green-800'
                                        : badgeStatus === 'failed'
                                          ? 'bg-red-100 text-red-800'
                                          : 'bg-yellow-100 text-yellow-800'
                                    }`}
                                  >
                                    {badgeStatus === 'passed'
                                      ? '✅ Test Passed'
                                      : badgeStatus === 'failed'
                                        ? '❌ Test Failed'
                                        : badgeStatus === 'in_progress'
                                          ? '⏳ Test In Progress'
                                          : `Test ${badgeStatus || 'Pending'}`}
                                  </span>
                                  {latestResult.submittedAt && (
                                    <div className="text-xs text-gray-500 mt-1">
                                      Submitted: {new Date(latestResult.submittedAt).toLocaleString()}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            {c._aiShortlisted && (
                              <div className="flex items-center space-x-2">
                                <span className="text-xs bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800 px-2 py-1 rounded flex items-center space-x-1">
                                  <span>🤖</span>
                                  <span>AI Shortlisted</span>
                                </span>
                                {c._aiScore && (
                                  <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded font-bold">
                                    {c._aiScore}/100
                                  </span>
                                )}
                              </div>
                            )}
                            {c._shortlisted && (
                              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                                Auto shortlisted
                              </span>
                            )}
                            {c.shortlisted && (
                              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                Shortlisted
                              </span>
                            )}

                            <div className="flex gap-2">
                              <button
                                className="text-sm px-3 py-1 border rounded hover:bg-gray-100"
                                onClick={() => toggleManualShortlist(c.candidate._id, !c.shortlisted)}
                              >
                                {c.shortlisted ? 'Unmark' : 'Shortlist'}
                              </button>
                              {c.shortlisted && (
                                <button
                                  className="text-sm px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                                  onClick={() => {
                                    setSelectedCandidate(c);
                                    setShowMessageModal(true);
                                  }}
                                >
                                  📧 Send Message
                                </button>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </main>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold mb-4">Recruitment Analytics</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{jobs.length}</div>
              <div className="text-sm text-gray-600">Total Jobs Posted</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {jobs.reduce((total, job) => total + (job.applicants?.length || 0), 0)}
              </div>
              <div className="text-sm text-gray-600">Total Applications</div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {candidates.filter(c => c.shortlisted).length}
              </div>
              <div className="text-sm text-gray-600">Shortlisted Candidates</div>
            </div>
          </div>
        </div>
      )}

      {/* Tests Tab */}
      {activeTab === 'tests' && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">My Tests ({tests.length})</h2>
          </div>
          
          {tests.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <p className="text-lg">No tests created yet</p>
              <p className="text-sm mt-2">Use the "Create Test" button above to create your first test</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tests.map(test => {
                // Calculate current status for scheduled tests
                const now = new Date();
                const startTime = test.startDateTime ? new Date(test.startDateTime) : null;
                const endTime = test.endDateTime ? new Date(test.endDateTime) : null;
                
                let status = 'draft';
                let statusColor = 'bg-gray-100 text-gray-800';
                
                if (startTime && endTime) {
                  if (now < startTime) {
                    status = 'upcoming';
                    statusColor = 'bg-yellow-100 text-yellow-800';
                  } else if (now >= startTime && now <= endTime) {
                    status = 'live';
                    statusColor = 'bg-green-100 text-green-800';
                  } else {
                    status = 'completed';
                    statusColor = 'bg-red-100 text-red-800';
                  }
                }

                return (
                  <div key={test._id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-lg">{test.title}</h3>
                      <div className="flex gap-2">
                        <span className={`px-2 py-1 text-xs rounded-full ${statusColor}`}>
                          {status.toUpperCase()}
                        </span>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          test.type === 'technical' ? 'bg-blue-100 text-blue-800' : 
                          test.type === 'aptitude' ? 'bg-purple-100 text-purple-800' : 
                          'bg-indigo-100 text-indigo-800'
                        }`}>
                          {test.type}
                        </span>
                      </div>
                    </div>
                    
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {test.description || 'No description provided'}
                    </p>

                    {/* Scheduling Information */}
                    {startTime && (
                      <div className="bg-gray-50 rounded p-2 mb-3 text-xs">
                        <div className="space-y-1">
                          <div>
                            <span className="font-medium text-gray-700">Start:</span>
                            <span className="ml-1 text-gray-600">
                              {startTime.toLocaleDateString()} {startTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </span>
                          </div>
                          {endTime && (
                            <div>
                              <span className="font-medium text-gray-700">End:</span>
                              <span className="ml-1 text-gray-600">
                                {endTime.toLocaleDateString()} {endTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                      <span>{test.questions?.length || 0} questions</span>
                      <span>{test.totalTimeMinutes || test.durationMinutes} minutes</span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => navigate(`/recruiter/test/${test._id}`)}
                        className="px-3 py-1 text-sm text-indigo-600 hover:text-indigo-800"
                      >
                        View
                      </button>
                      <button
                        onClick={() => navigate(test.type === 'technical' ? `/recruiter/edit-technical-test/${test._id}` : `/recruiter/edit-test/${test._id}`)}
                        className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={async () => {
                          console.log('🗑️ Delete button clicked for test:', test._id);
                          
                          if (!window.confirm('Are you sure you want to delete this test?')) {
                            return;
                          }

                          try {
                            console.log('Sending delete request for test:', test._id);
                            await fetchAPI(`/api/tests/${test._id}`, 'DELETE', null, token);
                            console.log('✅ Test deleted successfully');
                            setTests(prevTests => prevTests.filter(t => t._id !== test._id));
                            alert('Test deleted successfully!');
                          } catch (err) {
                            console.error('Error deleting test:', err);
                            alert('Failed to delete test: ' + err.message);
                          }
                        }}
                        className="px-3 py-1 text-sm text-red-600 hover:text-red-800"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Company Profile Tab */}
      {activeTab === 'company' && (
        <CompanyProfile />
      )}
      </div>

      {/* AI Shortlist Results Modal */}
      {showShortlist && (
        <GitHubShortlistDisplay
          jobId={selectedJob?._id}
          shortlistData={shortlistData}
          onClose={() => setShowShortlist(false)}
        />
      )}

      {/* Send Message Modal */}
      <SendMessageModal
        isOpen={showMessageModal}
        onClose={() => {
          setShowMessageModal(false);
          setSelectedCandidate(null);
        }}
        candidate={selectedCandidate}
        jobId={selectedJob?._id}
        jobTitle={selectedJob?.title}
      />
    </div>
  );
}
