// src/components/MyApplications.jsx
import React, { useEffect, useState } from 'react';
import { fetchAPI } from '../api/api';
import { Link } from 'react-router-dom';

export default function MyApplications() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchAPI('/application/my-applications', 'GET');
        setApps(data.applications || data || []);
      } catch (e) {
        setErr(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <p className="mt-6">Loading applications…</p>;
  if (err) return <p className="mt-6 text-red-600">Error: {err}</p>;

  return (
    <div className="p-6">
      <h2 className="text-2xl mb-4">My Applications</h2>
      {apps.length === 0 ? (
        <p>No applications yet — browse jobs and apply.</p>
      ) : (
        <table className="app-table">
          <thead>
            <tr>
              <th>Job</th>
              <th>Status</th>
              <th>Applied on</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {apps.map(a => (
              <tr key={a._id}>
                <td>{a.job?.title || '—'}</td>
                <td>{a.status}</td>
                <td>{new Date(a.createdAt).toLocaleDateString()}</td>
                <td>
                  {a.job?._id && <Link to={`/jobs/${a.job._id}`} className="link">View job</Link>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
