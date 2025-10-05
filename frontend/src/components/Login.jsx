import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginCandidate } from "../api";

function Login() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await loginCandidate(formData);
      localStorage.setItem("token", res.data.token); // Save token
      localStorage.setItem("user", JSON.stringify({ name: res.data.name, email: res.data.email })); // Save user info
      alert("Login successful!");
      navigate("/dashboard"); // Redirect to dashboard
    } catch (err) {
      alert("Login failed.");
    }
  };

  return (
    <div className="container mt-4" style={{ maxWidth: "400px" }}>
      <h3 className="text-center mb-3">Candidate Login</h3>
      <form onSubmit={handleSubmit}>
        <input className="form-control mb-2" name="email" placeholder="Email" onChange={handleChange} />
        <input className="form-control mb-2" name="password" placeholder="Password" type="password" onChange={handleChange} />
        <button className="btn btn-primary w-100">Login</button>
      </form>
    </div>
  );
}

export default Login;
