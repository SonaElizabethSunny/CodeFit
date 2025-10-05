import React, { useState } from "react";
import { registerCandidate } from "../api";

function Register() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    skills: "",
    resume: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await registerCandidate(formData);
      alert("Registration successful!");
      console.log(res.data);
    } catch (err) {
      console.error(err);
      alert("Registration failed.");
    }
  };

  return (
    <div className="container mt-4" style={{ maxWidth: "400px" }}>
      <h3 className="text-center mb-3">Candidate Register</h3>
      <form onSubmit={handleSubmit}>
        <input className="form-control mb-2" name="name" placeholder="Full Name" onChange={handleChange} />
        <input className="form-control mb-2" name="email" placeholder="Email" onChange={handleChange} />
        <input className="form-control mb-2" name="password" placeholder="Password" type="password" onChange={handleChange} />
        <input className="form-control mb-2" name="skills" placeholder="Skills" onChange={handleChange} />
        <input className="form-control mb-2" name="resume" placeholder="Resume Link" onChange={handleChange} />
        <button className="btn btn-success w-100">Register</button>
      </form>
    </div>
  );
}

export default Register;
