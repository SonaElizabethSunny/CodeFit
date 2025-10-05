import React, { useEffect, useState } from "react";
import { fetchJobs, applyJob } from "../api";
import { Link } from "react-router-dom";

function Dashboard() {
    const [jobs, setJobs] = useState([]);
    const token = localStorage.getItem("token");

    useEffect(() => {
        const getJobs = async () => {
            try {
                const res = await fetchJobs();
                setJobs(res.data);
            } catch (err) {
                console.error("Error fetching jobs:", err);
            }
        };
        getJobs();
    }, []);

    const handleApply = async (jobId) => {
        try {
            const res = await applyJob(token, { jobId });
            alert(res.data.message);
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.message || "Failed to apply");
        }
    };

    return (
        <div className="container mt-4">
            <h2>Available Jobs</h2>
            {jobs.length === 0 ? (
                <p>No jobs found.</p>
            ) : (
                <div className="row">
                    {jobs.map((job) => (
                        <div key={job._id} className="col-md-6 mb-3">
                            <div className="card p-3">
                                <h5>
                                    <Link to={`/jobs/${job._id}`}>{job.title}</Link>
                                </h5>
                                <p>{job.description}</p>
                                <p><strong>Company:</strong> {job.company?.name}</p>
                                <button className="btn btn-primary" onClick={() => handleApply(job._id)}>
                                    Apply
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Dashboard;
