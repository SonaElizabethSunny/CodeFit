// src/components/Navbar.jsx
import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function Navbar() {
  const navigate = useNavigate();
  const { user, token, logout } = useContext(AuthContext);
  const role = user?.role || localStorage.getItem('role');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <span className="text-2xl font-bold text-indigo-600">
              CodeFit
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center gap-3">
            {!token ? (
              <>
                <Link 
                  to="/login" 
                  className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium rounded-lg hover:bg-gray-100 transition-all"
                >
                  Login
                </Link>
                <Link 
                  to="/register" 
                  className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-all"
                >
                  Register
                </Link>
              </>
            ) : (
              <>
                {role === 'candidate' && (
                  <>
                    <Link 
                      to="/dashboard" 
                      className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium rounded-lg hover:bg-gray-100 transition-all"
                    >
                      Dashboard
                    </Link>
                  </>
                )}
                {role === 'recruiter' && (
                  <>
                    <Link 
                      to="/recruiter/dashboard" 
                      className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium rounded-lg hover:bg-gray-100 transition-all"
                    >
                      Dashboard
                    </Link>
                    <Link 
                      to="/recruiter/post-job" 
                      className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-all"
                    >
                      Post Job
                    </Link>
                  </>
                )}
                
                {/* User Profile */}
                <div className="ml-2 px-3 py-2 bg-gray-100 rounded-lg flex items-center gap-2">
                  <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <span className="text-gray-900 font-medium text-sm">{user?.name || 'User'}</span>
                </div>

                <button 
                  onClick={handleLogout} 
                  className="ml-2 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-all"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
