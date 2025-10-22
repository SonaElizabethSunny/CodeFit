// src/components/MultiStepApplicationForm.jsx
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchAPI } from '../api/api';

export default function MultiStepApplicationForm() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    github: '',
    linkedin: '',
    resumeText: '',
    coverLetter: '',
  });

  const next = () => setStep(s => Math.min(3, s + 1));
  const back = () => setStep(s => Math.max(1, s - 1));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      // Endpoint assumed: POST /application/apply  body { jobId, application: {...} }
      const body = { jobId, application: form };
      await fetchAPI('/application/apply', 'POST', body);
      navigate('/my-applications');
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl mb-4">Apply for Job</h2>

      <form onSubmit={handleSubmit}>
        {step === 1 && (
          <div className="space-y-3">
            <label>Full name</label>
            <input value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} required />
            <label>Email</label>
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
            <label>Phone</label>
            <input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <label>GitHub (full URL)</label>
            <input value={form.github} onChange={e => setForm({...form, github: e.target.value})} />
            <label>LinkedIn</label>
            <input value={form.linkedin} onChange={e => setForm({...form, linkedin: e.target.value})} />
            <label>Paste resume / summary</label>
            <textarea value={form.resumeText} onChange={e => setForm({...form, resumeText: e.target.value})} rows={6} required />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <label>Cover letter (optional)</label>
            <textarea value={form.coverLetter} onChange={e => setForm({...form, coverLetter: e.target.value})} rows={6} />
            <div className="text-sm text-gray-600">Review your details before submitting.</div>

            <div>
              <h4 className="font-medium">Preview</h4>
              <p><strong>Name:</strong> {form.fullName}</p>
              <p><strong>Email:</strong> {form.email}</p>
              <p><strong>GitHub:</strong> {form.github || '—'}</p>
            </div>
          </div>
        )}

        <div className="mt-4 flex gap-3">
          {step > 1 && <button type="button" onClick={back} className="btn-outline">Back</button>}
          {step < 3 && <button type="button" onClick={next} className="btn">Next</button>}
          {step === 3 && (
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit application'}
            </button>
          )}
        </div>

        {error && <p className="mt-3 text-red-600">{error}</p>}
      </form>
    </div>
  );
}
