import axios from "axios";

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
});

// Candidate APIs
export const registerCandidate = (data) => API.post("/auth/candidate/register", data);
export const loginCandidate = (data) => API.post("/auth/candidate/login", data);
export const fetchJobs = () => API.get("/auth/candidate/jobs");
export const fetchJobDetails = (id) => API.get(`/auth/candidate/jobs/${id}`);
export const applyJob = (token, data) =>
  API.post("/auth/candidate/applications/apply", data, {
    headers: { Authorization: `Bearer ${token}` },
  });
