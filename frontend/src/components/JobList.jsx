// src/components/JobList.jsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAPI } from '../api/api';

export default function JobList() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchAPI('/jobs', 'GET');
        // backend may return { jobs: [...] } or [...]
        setJobs(data.jobs || data || []);
      } catch (e) {
        setErr(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <p className="mt-6">Loading jobs…</p>;
  if (err) return <p className="mt-6 text-red-600">Error: {err}</p>;

  return (
    <div className="p-6">
      <h2 className="text-2xl mb-4">Available Jobs</h2>
      {jobs.length === 0 ? (
        <p>No jobs available currently.</p>
      ) : (
        <ul className="job-list">
          {jobs.map(job => (
            <li key={job._id} className="job-card">
              <div>
                <h3 className="job-title">{job.title}</h3>
                <p className="job-location">{job.location || 'Remote'}</p>
                <p className="job-summary">{job.description?.slice(0, 160)}{job.description && job.description.length > 160 ? '…' : ''}</p>
              </div>
              <div className="job-actions">
                <Link to={`/jobs/${job._id}`} className="btn">View</Link>
                <Link to={`/apply/${job._id}`} className="btn-outline">Apply</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
