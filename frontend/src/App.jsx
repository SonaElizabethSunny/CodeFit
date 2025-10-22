import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { AuthProvider } from './context/AuthContext';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import RecruiterDashboard from './components/RecruiterDashboard';
import JobPostForm from './components/JobPostForm';
import TestCreate from './components/TestCreate';
import TechnicalTestCreate from './components/TechnicalTestCreate';
import ScheduledTestCreate from './components/ScheduledTestCreate';
import TestTaking from './components/TestTaking';
import JobDetails from './components/JobDetails';
import TestDetails from './components/TestDetails';
import CodingInterface from './components/CodingInterface';
import CandidateTestInterface from './components/CandidateTestInterface';
import CandidateTestList from './components/CandidateTestList';
import CandidateTestDashboard from './components/CandidateTestDashboard';
import CodingTestCreator from './components/CodingTestCreator';
import CandidateCodingInterface from './components/CandidateCodingInterface';
import PrivateRoute from './components/PrivateRoute';
import './App.css';

const App = () => (
  <AuthProvider>
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Candidate Routes */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/jobs/:id"
          element={
            <PrivateRoute>
              <JobDetails />
            </PrivateRoute>
          }
        />
        <Route
          path="/test/:testId"
          element={
            <PrivateRoute>
              <TestTaking />
            </PrivateRoute>
          }
        />

        {/* Recruiter Routes */}
        <Route
          path="/recruiter/dashboard"
          element={
            <PrivateRoute>
              <RecruiterDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/recruiter/create-test"
          element={
            <PrivateRoute>
              <TestCreate />
            </PrivateRoute>
          }
        />
        <Route
          path="/recruiter/create-technical-test"
          element={
            <PrivateRoute>
              <TechnicalTestCreate />
            </PrivateRoute>
          }
        />
        <Route
          path="/recruiter/post-job"
          element={
            <PrivateRoute>
              <JobPostForm />
            </PrivateRoute>
          }
        />
        <Route
          path="/recruiter/test/create"
          element={
            <PrivateRoute>
              <ScheduledTestCreate />
            </PrivateRoute>
          }
        />
        <Route
          path="/recruiter/coding-test/create"
          element={
            <PrivateRoute>
              <CodingTestCreator />
            </PrivateRoute>
          }
        />
        <Route
          path="/recruiter/test/:testId"
          element={
            <PrivateRoute>
              <TestDetails />
            </PrivateRoute>
          }
        />
        <Route
          path="/test/:testId/take"
          element={
            <PrivateRoute>
              <CodingInterface />
            </PrivateRoute>
          }
        />
        <Route
          path="/candidate/dashboard"
          element={
            <PrivateRoute>
              <CandidateTestDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/candidate/tests"
          element={
            <PrivateRoute>
              <CandidateTestList />
            </PrivateRoute>
          }
        />
        <Route
          path="/candidate/test/:testId"
          element={
            <PrivateRoute>
              <CandidateTestInterface />
            </PrivateRoute>
          }
        />
        <Route
          path="/candidate/coding-test/:testId"
          element={
            <PrivateRoute>
              <CandidateCodingInterface />
            </PrivateRoute>
          }
        />
      </Routes>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
    </Router>
  </AuthProvider>
);

export default App;
