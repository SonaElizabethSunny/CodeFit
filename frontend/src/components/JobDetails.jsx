import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { fetchJobDetails, applyJob } from "../api";

function JobDetails() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const getJob = async () => {
      try {
        const res = await fetchJobDetails(id);
        setJob(res.data);
      } catch (err) {
        console.error("Error fetching job details:", err);
      }
    };
    getJob();
  }, [id]);

  const handleApply = async () => {
    try {
      const res = await applyJob(token, { jobId: id });
      alert(res.data.message);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to apply");
    }
  };

  if (!job) return <p>Loading job details...</p>;

  return (
    <div className="container mt-4">
      <h2>{job.title}</h2>
      <p><strong>Company:</strong> {job.company?.name}</p>
      <p><strong>Description:</strong> {job.description}</p>
      <p><strong>Skills Required:</strong> {job.skills?.join(", ") || "Not specified"}</p>
      <button className="btn btn-primary" onClick={handleApply}>Apply</button>
    </div>
  );
}

export default JobDetails;
