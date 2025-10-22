import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';

const SendMessageModal = ({ isOpen, onClose, candidate, jobId, jobTitle }) => {
  const { token } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    messageType: 'interview_invitation',
    subject: '',
    message: '',
    priority: 'high',
    interviewDate: '',
    interviewTime: '',
    interviewType: 'video',
    interviewLocation: '',
    meetingLink: '',
    documentsRequired: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      console.log('📧 Preparing to send message...');
      console.log('Candidate:', candidate);
      console.log('Job ID:', jobId);
      
      // Prepare interview details
      const interviewDetails = formData.messageType === 'interview_invitation' ? {
        date: formData.interviewDate || undefined,
        time: formData.interviewTime || undefined,
        type: formData.interviewType || undefined,
        location: formData.interviewLocation || undefined,
        meetingLink: formData.meetingLink || undefined
      } : undefined;

      // Prepare documents required
      const documentsRequired = formData.documentsRequired
        ? formData.documentsRequired.split('\n').filter(d => d.trim())
        : [];

      // Extract correct candidate ID - handle nested structure
      const candidateId = candidate.candidate?._id || candidate.candidateId || candidate._id;
      
      console.log('Extracted candidate ID:', candidateId);
      
      if (!candidateId) {
        console.error('❌ No candidate ID found');
        setError('Invalid candidate data - no ID found');
        setLoading(false);
        return;
      }

      if (!jobId) {
        console.error('❌ No job ID found');
        setError('Invalid job data - no job ID');
        setLoading(false);
        return;
      }

      const payload = {
        candidateId,
        jobId,
        messageType: formData.messageType,
        subject: formData.subject,
        message: formData.message,
        priority: formData.priority,
        interviewDetails,
        documentsRequired
      };

      console.log('Payload:', payload);

      const response = await fetchAPI('/api/messages/send', 'POST', payload, token);
      
      console.log('Response:', response);

      if (response.success) {
        console.log('✅ Message sent successfully');
        setSuccess('Message sent successfully!');
        setTimeout(() => {
          onClose();
          // Reset form
          setFormData({
            messageType: 'interview_invitation',
            subject: '',
            message: '',
            priority: 'high',
            interviewDate: '',
            interviewTime: '',
            interviewType: 'video',
            interviewLocation: '',
            meetingLink: '',
            documentsRequired: ''
          });
        }, 1500);
      } else {
        console.error('❌ Response indicates failure:', response);
        setError(response.message || 'Failed to send message');
      }
    } catch (err) {
      console.error('❌ Error sending message:', err);
      setError(err.message || 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full my-8">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">
              Send Message to Candidate
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="mt-2 text-sm text-gray-600">
            <p><strong>Candidate:</strong> {candidate.candidate?.name || candidate.name || 'Unknown'}</p>
            <p><strong>Job:</strong> {jobTitle}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
              {success}
            </div>
          )}

          {/* Message Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Message Type *
            </label>
            <select
              name="messageType"
              value={formData.messageType}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            >
              <option value="interview_invitation">Interview Invitation</option>
              <option value="document_request">Document Request</option>
              <option value="general">General Message</option>
              <option value="offer">Job Offer</option>
            </select>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Priority *
            </label>
            <select
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Subject *
            </label>
            <input
              type="text"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              placeholder="e.g., HR Interview Invitation"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>

          {/* Message */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Message *
            </label>
            <textarea
              name="message"
              value={formData.message}
              onChange={handleChange}
              rows={6}
              placeholder="Enter your message here..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>

          {/* Interview Details (conditional) */}
          {formData.messageType === 'interview_invitation' && (
            <div className="bg-blue-50 p-4 rounded-lg space-y-4">
              <h3 className="font-semibold text-gray-900 mb-2">Interview Details</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Interview Date
                  </label>
                  <input
                    type="date"
                    name="interviewDate"
                    value={formData.interviewDate}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Interview Time
                  </label>
                  <input
                    type="time"
                    name="interviewTime"
                    value={formData.interviewTime}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Interview Type
                </label>
                <select
                  name="interviewType"
                  value={formData.interviewType}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="video">Video Call</option>
                  <option value="phone">Phone Call</option>
                  <option value="in-person">In-Person</option>
                </select>
              </div>

              {formData.interviewType === 'video' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Meeting Link
                  </label>
                  <input
                    type="url"
                    name="meetingLink"
                    value={formData.meetingLink}
                    onChange={handleChange}
                    placeholder="https://meet.google.com/..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}

              {formData.interviewType === 'in-person' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Location/Address
                  </label>
                  <textarea
                    name="interviewLocation"
                    value={formData.interviewLocation}
                    onChange={handleChange}
                    rows={2}
                    placeholder="Enter interview location..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}
            </div>
          )}

          {/* Documents Required */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Documents Required (one per line)
            </label>
            <textarea
              name="documentsRequired"
              value={formData.documentsRequired}
              onChange={handleChange}
              rows={4}
              placeholder="Updated Resume&#10;Passport Copy&#10;Educational Certificates&#10;Experience Letters"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SendMessageModal;
