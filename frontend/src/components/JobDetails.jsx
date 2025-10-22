import React, { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';
import Navbar from './Navbar';

export default function JobDetails() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetchJobDetails();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchJobDetails = async () => {
    try {
      const data = await fetchAPI(`/api/jobs/${id}`, 'GET');
      setJob(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    if (!user || user.role !== 'candidate') {
      navigate('/login');
      return;
    }

    setApplying(true);
    try {
      await fetchAPI(`/api/jobs/${id}/apply`, 'POST', {}, token);
      alert('Application submitted successfully!');
      navigate('/dashboard');
    } catch (err) {
      alert(err.message || 'Failed to apply for job');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading job details...</p>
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
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <p className="text-gray-600 mb-4">Job not found</p>
            <button
              onClick={() => navigate('/dashboard')}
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-8">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">{job.title}</h1>
                <div className="flex items-center gap-4 text-indigo-100">
                  <span className="flex items-center gap-1">
                    <span>🏢</span>
                    {job.company?.name || 'Company'}
                  </span>
                  <span className="flex items-center gap-1">
                    <span>📍</span>
                    {job.location || 'Remote'}
                  </span>
                  <span className="flex items-center gap-1">
                    <span>💼</span>
                    {job.type || 'Full-time'}
                  </span>
                </div>
              </div>
              
              {user?.role === 'candidate' && (
                <button
                  onClick={handleApply}
                  disabled={applying}
                  className="px-8 py-3 bg-white text-indigo-600 font-semibold rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {applying ? 'Applying...' : 'Apply Now'}
                </button>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="p-8">
            {/* Job Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="text-blue-600 font-semibold mb-1">Experience Level</div>
                <div className="text-gray-900">{job.experienceLevel || 'Not specified'}</div>
              </div>
              
              {job.salaryRange && (job.salaryRange.min || job.salaryRange.max) && (
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="text-green-600 font-semibold mb-1">Salary Range</div>
                  <div className="text-gray-900">
                    {job.salaryRange.min && job.salaryRange.max 
                      ? `${job.salaryRange.currency} ${job.salaryRange.min.toLocaleString()} - ${job.salaryRange.max.toLocaleString()}`
                      : job.salaryRange.min 
                      ? `${job.salaryRange.currency} ${job.salaryRange.min.toLocaleString()}+`
                      : `Up to ${job.salaryRange.currency} ${job.salaryRange.max.toLocaleString()}`
                    }
                  </div>
                </div>
              )}
              
              {job.deadline && (
                <div className="bg-orange-50 rounded-lg p-4">
                  <div className="text-orange-600 font-semibold mb-1">Application Deadline</div>
                  <div className="text-gray-900">{new Date(job.deadline).toLocaleDateString()}</div>
                </div>
              )}
            </div>

            {/* Job Description */}
            <div className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Job Description</h2>
              <div className="prose max-w-none">
                <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {job.description}
                </p>
              </div>
            </div>

            {/* Required Skills */}
            {job.requiredSkills && job.requiredSkills.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">Required Skills</h2>
                <div className="flex flex-wrap gap-3">
                  {job.requiredSkills.map((skill, index) => (
                    <span
                      key={index}
                      className="px-4 py-2 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Company Info */}
            {job.company && (
              <div className="mb-8">
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">About the Company</h2>
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{job.company.name}</h3>
                  <p className="text-gray-700">{job.company.description || 'No company description available.'}</p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4 pt-6 border-t border-gray-200">
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                Back to Jobs
              </button>
              
              {user?.role === 'candidate' && (
                <button
                  onClick={handleApply}
                  disabled={applying}
                  className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {applying ? 'Applying...' : 'Apply for this Position'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
