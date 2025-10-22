import React, { useState, useEffect, useContext, useCallback } from 'react';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';

const CandidateMessages = () => {
  const { token } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchMessages = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetchAPI('/api/messages/candidate/inbox', 'GET', null, token);
      
      if (response.success) {
        setMessages(response.data);
        setUnreadCount(response.unreadCount || 0);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch messages');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const markAsRead = async (messageId) => {
    try {
      await fetchAPI(`/api/messages/${messageId}/read`, 'PATCH', null, token);
      
      // Update local state
      setMessages(messages.map(msg => 
        msg._id === messageId ? { ...msg, isRead: true, readAt: new Date() } : msg
      ));
      setUnreadCount(Math.max(0, unreadCount - 1));
    } catch (err) {
      console.error('Failed to mark message as read:', err);
    }
  };

  const openMessage = (message) => {
    setSelectedMessage(message);
    if (!message.isRead) {
      markAsRead(message._id);
    }
  };

  const getMessageIcon = (type) => {
    switch (type) {
      case 'interview_invitation':
        return '📅';
      case 'document_request':
        return '📄';
      case 'offer':
        return '🎉';
      case 'rejection':
        return '❌';
      default:
        return '📧';
    }
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      urgent: 'bg-red-100 text-red-800',
      high: 'bg-orange-100 text-orange-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-gray-100 text-gray-800'
    };
    
    return (
      <span className={`text-xs px-2 py-1 rounded-full ${colors[priority] || colors.medium}`}>
        {priority?.toUpperCase()}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="text-center text-gray-600">Loading messages...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="text-center text-red-600">{error}</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Messages from Recruiters</h2>
          {unreadCount > 0 && (
            <span className="bg-blue-600 text-white text-sm px-3 py-1 rounded-full">
              {unreadCount} Unread
            </span>
          )}
        </div>
        <p className="text-gray-600 mt-1">Important updates about your applications</p>
      </div>

      {messages.length === 0 ? (
        <div className="p-12 text-center text-gray-500">
          <div className="text-6xl mb-4">📭</div>
          <p className="text-lg">No messages yet</p>
          <p className="text-sm mt-2">Recruiters will send you messages here about your applications</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200">
          {messages.map((message) => (
            <div
              key={message._id}
              className={`p-6 hover:bg-gray-50 cursor-pointer transition-colors ${
                !message.isRead ? 'bg-blue-50' : ''
              }`}
              onClick={() => openMessage(message)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="text-2xl">{getMessageIcon(message.messageType)}</span>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className={`text-lg font-semibold ${!message.isRead ? 'text-blue-900' : 'text-gray-900'}`}>
                          {message.subject}
                        </h3>
                        {!message.isRead && (
                          <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">
                            NEW
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        <span className="font-medium">{message.recruiterId?.companyName || 'Company'}</span>
                        {' • '}
                        <span>{message.jobId?.title || 'Job'}</span>
                      </div>
                    </div>
                  </div>
                  
                  <p className="text-gray-700 line-clamp-2 mb-2">
                    {message.message}
                  </p>

                  <div className="flex items-center space-x-3 text-sm">
                    <span className="text-gray-500">
                      {new Date(message.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                    {getPriorityBadge(message.priority)}
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openMessage(message);
                  }}
                  className="ml-4 text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  View Details →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Message Detail Modal */}
      {selectedMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full my-8">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="text-3xl">{getMessageIcon(selectedMessage.messageType)}</span>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      {selectedMessage.subject}
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                      From: <span className="font-medium">{selectedMessage.recruiterId?.companyName}</span>
                      {' • '}
                      Job: <span className="font-medium">{selectedMessage.jobId?.title}</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedMessage(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              <div className="flex items-center space-x-3">
                <span className="text-sm text-gray-600">Priority:</span>
                {getPriorityBadge(selectedMessage.priority)}
                <span className="text-sm text-gray-600 ml-4">
                  Sent: {new Date(selectedMessage.createdAt).toLocaleString()}
                </span>
              </div>

              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Message:</h3>
                <div className="text-gray-700 whitespace-pre-wrap">{selectedMessage.message}</div>
              </div>

              {/* Interview Details */}
              {selectedMessage.interviewDetails && Object.keys(selectedMessage.interviewDetails).length > 0 && (
                <div className="bg-blue-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">📅 Interview Details:</h3>
                  <div className="space-y-2 text-gray-700">
                    {selectedMessage.interviewDetails.date && (
                      <p><strong>Date:</strong> {new Date(selectedMessage.interviewDetails.date).toLocaleDateString()}</p>
                    )}
                    {selectedMessage.interviewDetails.time && (
                      <p><strong>Time:</strong> {selectedMessage.interviewDetails.time}</p>
                    )}
                    {selectedMessage.interviewDetails.type && (
                      <p><strong>Type:</strong> {selectedMessage.interviewDetails.type}</p>
                    )}
                    {selectedMessage.interviewDetails.location && (
                      <p><strong>Location:</strong> {selectedMessage.interviewDetails.location}</p>
                    )}
                    {selectedMessage.interviewDetails.meetingLink && (
                      <p>
                        <strong>Meeting Link:</strong>{' '}
                        <a
                          href={selectedMessage.interviewDetails.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {selectedMessage.interviewDetails.meetingLink}
                        </a>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Documents Required */}
              {selectedMessage.documentsRequired && selectedMessage.documentsRequired.length > 0 && (
                <div className="bg-yellow-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">📄 Documents Required:</h3>
                  <ul className="list-disc list-inside space-y-1 text-gray-700">
                    {selectedMessage.documentsRequired.map((doc, index) => (
                      <li key={index}>{doc}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200">
              <button
                onClick={() => setSelectedMessage(null)}
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateMessages;
