import React, { useState, useEffect } from 'react';
import { fetchAPI } from '../api/api';

const GitHubShortlistDisplay = ({ jobId, shortlistData, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [shortlist, setShortlist] = useState(shortlistData || null);
  const [sortBy, setSortBy] = useState('score');
  const [sortOrder, setSortOrder] = useState('desc');
  const [filterLevel, setFilterLevel] = useState('all');

  useEffect(() => {
    if (!shortlistData && jobId) {
      fetchShortlistResults();
    }
  }, [jobId, shortlistData]);

  const fetchShortlistResults = async () => {
    try {
      setLoading(true);
      const response = await fetchAPI(`/api/github/shortlist/${jobId}`);
      if (response.success) {
        setShortlist(response.data);
      }
    } catch (error) {
      console.error('Error fetching shortlist:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = async () => {
    try {
      const response = await fetch(`http://localhost:3000/api/github/shortlist/${jobId}/export`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `github-shortlist-${shortlist?.jobTitle || 'results'}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export CSV');
    }
  };

  const sortedAndFilteredCandidates = () => {
    if (!shortlist?.shortlist) return [];

    let filtered = shortlist.shortlist;
    
    // Filter by experience level
    if (filterLevel !== 'all') {
      filtered = filtered.filter(candidate => 
        candidate.experienceLevel?.toLowerCase() === filterLevel.toLowerCase()
      );
    }

    // Sort candidates
    return filtered.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (sortBy === 'name') {
        aValue = aValue?.toLowerCase() || '';
        bValue = bValue?.toLowerCase() || '';
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600 bg-green-50';
    if (score >= 70) return 'text-yellow-600 bg-yellow-50';
    if (score >= 60) return 'text-orange-600 bg-orange-50';
    return 'text-red-600 bg-red-50';
  };

  const getRecommendationBadge = (recommendation) => {
    const colors = {
      'Hire': 'bg-green-100 text-green-800',
      'Consider': 'bg-yellow-100 text-yellow-800',
      'Review': 'bg-orange-100 text-orange-800'
    };
    return colors[recommendation] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <div className="flex items-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span>Loading shortlist results...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!shortlist) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8 max-w-md">
          <h3 className="text-lg font-semibold mb-4">No Shortlist Found</h3>
          <p className="text-gray-600 mb-4">No AI analysis results found for this job. Run the GitHub shortlist first.</p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const candidates = sortedAndFilteredCandidates();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-7xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">🤖 AI GitHub Shortlist Results</h2>
              <p className="text-blue-100 mt-1">{shortlist.jobTitle}</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 text-2xl"
            >
              ✕
            </button>
          </div>
          
          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mt-4">
            <div className="bg-white bg-opacity-20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold">{shortlist.totalCandidates}</div>
              <div className="text-sm text-blue-100">Total Applicants</div>
            </div>
            <div className="bg-white bg-opacity-20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold">{shortlist.analyzedCandidates}</div>
              <div className="text-sm text-blue-100">With GitHub</div>
            </div>
            <div className="bg-white bg-opacity-20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold">{shortlist.shortlistedCount}</div>
              <div className="text-sm text-blue-100">Shortlisted</div>
            </div>
            <div className="bg-white bg-opacity-20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold">{Math.round(shortlist.processingTime / 1000)}s</div>
              <div className="text-sm text-blue-100">Processing Time</div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* Sort Controls */}
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium">Sort by:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              >
                <option value="score">Score</option>
                <option value="name">Name</option>
                <option value="experienceLevel">Experience</option>
                <option value="totalRepos">Repositories</option>
                <option value="totalStars">Stars</option>
              </select>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              >
                <option value="desc">High to Low</option>
                <option value="asc">Low to High</option>
              </select>
            </div>

            {/* Filter Controls */}
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium">Filter:</label>
              <select
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              >
                <option value="all">All Levels</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="expert">Expert</option>
              </select>
            </div>
          </div>

          {/* Export Button */}
          <button
            onClick={exportToCSV}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 text-sm flex items-center space-x-2"
          >
            <span>📊</span>
            <span>Export CSV</span>
          </button>
        </div>

        {/* Results Table */}
        <div className="overflow-auto max-h-[60vh]">
          <table className="w-full">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold">Rank</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Candidate</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">GitHub</th>
                <th className="px-4 py-3 text-center text-sm font-semibold">AI Score</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Summary</th>
                <th className="px-4 py-3 text-center text-sm font-semibold">Experience</th>
                <th className="px-4 py-3 text-center text-sm font-semibold">Languages</th>
                <th className="px-4 py-3 text-center text-sm font-semibold">Repos</th>
                <th className="px-4 py-3 text-center text-sm font-semibold">Recommendation</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((candidate, index) => (
                <tr key={candidate.email} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center">
                      <span className="text-lg font-bold text-gray-500">#{index + 1}</span>
                      {index < 3 && (
                        <span className="ml-2 text-lg">
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>
                      <div className="font-semibold">{candidate.name}</div>
                      <div className="text-sm text-gray-500">{candidate.email}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={candidate.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 text-sm flex items-center space-x-1"
                    >
                      <span>🔗</span>
                      <span>View Profile</span>
                    </a>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${getScoreColor(candidate.score)}`}>
                      {candidate.score}/100
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm text-gray-700 max-w-xs">
                      {candidate.summary}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                      {candidate.experienceLevel || 'N/A'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="text-xs">
                      {candidate.primaryLanguages?.slice(0, 3).join(', ') || 'N/A'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="text-sm">
                      <div>{candidate.totalRepos || 0} repos</div>
                      <div className="text-xs text-gray-500">{candidate.totalStars || 0} ⭐</div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getRecommendationBadge(candidate.recommendation)}`}>
                      {candidate.recommendation}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {candidates.length === 0 && (
          <div className="p-8 text-center text-gray-500">
            <div className="text-4xl mb-4">🔍</div>
            <div className="text-lg font-medium">No candidates match the current filters</div>
            <div className="text-sm">Try adjusting your filter criteria</div>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div>
              Showing {candidates.length} of {shortlist.shortlistedCount} shortlisted candidates
            </div>
            <div>
              Analysis completed on {new Date(shortlist.createdAt).toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GitHubShortlistDisplay;
