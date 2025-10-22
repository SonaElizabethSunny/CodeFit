import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';

const GitHubAnalysis = () => {
  const [githubUrl, setGithubUrl] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { token } = useContext(AuthContext);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!githubUrl.trim()) return;

    setLoading(true);
    setError('');
    
    try {
      const data = await fetchAPI('/api/github/analyze', 'POST', { githubUrl }, token);
      setAnalysis(data);
    } catch (err) {
      setError(err.message || 'Failed to analyze GitHub profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          AI-Powered GitHub Analysis
        </h2>

        {/* GitHub URL Input */}
        <form onSubmit={handleAnalyze} className="mb-8">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                GitHub Profile URL
              </label>
              <input
                type="url"
                placeholder="https://github.com/yourusername"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                required
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Analyzing...' : 'Analyze Profile'}
              </button>
            </div>
          </div>
        </form>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            <p className="mt-2 text-gray-600">Analyzing your GitHub profile with AI...</p>
          </div>
        )}

        {/* Analysis Results */}
        {analysis && (
          <div className="space-y-6">
            {/* GitHub Stats */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">GitHub Statistics</h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-indigo-600">
                    {analysis.githubStats?.publicRepos || 0}
                  </div>
                  <div className="text-sm text-gray-600">Public Repos</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {analysis.githubStats?.followers || 0}
                  </div>
                  <div className="text-sm text-gray-600">Followers</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {analysis.githubStats?.following || 0}
                  </div>
                  <div className="text-sm text-gray-600">Following</div>
                </div>
              </div>
            </div>

            {/* AI Analysis */}
            {analysis.analysis && (
              <>
                {/* Skills */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    🚀 Top Technical Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {analysis.analysis.skills?.map((skill, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Experience Level */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    📊 Experience Level
                  </h3>
                  <div className="flex items-center">
                    <span className="text-2xl font-bold text-green-600">
                      {analysis.analysis.experienceLevel}
                    </span>
                    <div className="ml-4 flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          analysis.analysis.experienceLevel === 'Advanced'
                            ? 'bg-green-500 w-full'
                            : analysis.analysis.experienceLevel === 'Intermediate'
                            ? 'bg-yellow-500 w-2/3'
                            : 'bg-blue-500 w-1/3'
                        }`}
                      ></div>
                    </div>
                  </div>
                </div>

                {/* Areas of Expertise */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    💡 Areas of Expertise
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {analysis.analysis.expertise?.map((area, index) => (
                      <div key={index} className="flex items-center">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full mr-3"></div>
                        <span className="text-gray-700">{area}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommended Roles */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    🎯 Recommended Job Roles
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {analysis.analysis.recommendedRoles?.map((role, index) => (
                      <div
                        key={index}
                        className="p-3 bg-green-50 border border-green-200 rounded-lg"
                      >
                        <span className="text-green-800 font-medium">{role}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI Summary */}
                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    🤖 AI Technical Profile Summary
                  </h3>
                  <p className="text-gray-700 leading-relaxed">
                    {analysis.analysis.summary}
                  </p>
                </div>
              </>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4 pt-4">
              <button
                onClick={() => setAnalysis(null)}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
              >
                Analyze Another Profile
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Export Analysis
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GitHubAnalysis;
