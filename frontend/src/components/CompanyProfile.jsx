import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { fetchAPI } from '../api/api';

const CompanyProfile = () => {
  const { token } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    companyName: '',
    companyDescription: '',
    industry: 'Technology',
    companySize: '1-10 employees',
    foundedYear: '',
    headquarters: {
      city: '',
      state: '',
      country: ''
    },
    website: '',
    linkedinUrl: '',
    companyLogo: '',
    benefits: [],
    techStack: [],
    companyValues: [],
    workCulture: {
      remote: false,
      hybrid: false,
      onsite: true,
      flexibleHours: false
    },
    contactInfo: {
      email: '',
      phone: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: ''
      }
    },
    socialMedia: {
      twitter: '',
      facebook: '',
      instagram: '',
      github: ''
    },
    isPublic: true
  });

  const industries = [
    'Technology', 'Healthcare', 'Finance', 'Education', 'Manufacturing',
    'Retail', 'Consulting', 'Media & Entertainment', 'Real Estate',
    'Transportation', 'Energy', 'Government', 'Non-profit', 'Other'
  ];

  const companySizes = [
    '1-10 employees', '11-50 employees', '51-200 employees',
    '201-500 employees', '501-1000 employees', '1001-5000 employees', '5000+ employees'
  ];

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await fetchAPI('/api/company-profiles/my/profile', 'GET', null, token);
      if (response.success) {
        setProfile(response.data);
        setFormData(response.data);
      }
    } catch (error) {
      console.log('No existing profile found');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedCompanyName = formData.companyName.trim();
    const trimmedDescription = formData.companyDescription.trim();
    const trimmedCountry = formData.headquarters?.country?.trim();
    const trimmedEmail = formData.contactInfo?.email?.trim();

    if (!trimmedCompanyName) {
      alert('Company name is required.');
      return;
    }

    if (!trimmedDescription) {
      alert('Company description is required.');
      return;
    }

    if (!trimmedCountry) {
      alert('Headquarters country is required.');
      return;
    }

    if (!trimmedEmail) {
      alert('Contact email is required.');
      return;
    }

    const sanitizeArray = (value) =>
      Array.isArray(value) ? value.map((item) => item.trim()).filter(Boolean) : [];

    const sanitizeOptionalString = (value) => {
      const trimmed = value?.trim();
      return trimmed ? trimmed : undefined;
    };

    const payload = {
      companyName: trimmedCompanyName,
      companyDescription: trimmedDescription,
      industry: formData.industry,
      companySize: formData.companySize,
      foundedYear: formData.foundedYear ? Number(formData.foundedYear) : undefined,
      headquarters: {
        city: formData.headquarters?.city?.trim() || undefined,
        state: formData.headquarters?.state?.trim() || undefined,
        country: trimmedCountry,
      },
      website: sanitizeOptionalString(formData.website),
      linkedinUrl: sanitizeOptionalString(formData.linkedinUrl),
      companyLogo: sanitizeOptionalString(formData.companyLogo),
      benefits: sanitizeArray(formData.benefits),
      techStack: sanitizeArray(formData.techStack),
      companyValues: sanitizeArray(formData.companyValues),
      workCulture: {
        remote: !!formData.workCulture?.remote,
        hybrid: !!formData.workCulture?.hybrid,
        onsite: !!formData.workCulture?.onsite,
        flexibleHours: !!formData.workCulture?.flexibleHours,
      },
      contactInfo: {
        email: trimmedEmail,
        phone: sanitizeOptionalString(formData.contactInfo?.phone),
        address: {
          street: formData.contactInfo?.address?.street?.trim() || undefined,
          city: formData.contactInfo?.address?.city?.trim() || undefined,
          state: formData.contactInfo?.address?.state?.trim() || undefined,
          zipCode: formData.contactInfo?.address?.zipCode?.trim() || undefined,
          country: formData.contactInfo?.address?.country?.trim() || undefined,
        },
      },
      socialMedia: {
        twitter: sanitizeOptionalString(formData.socialMedia?.twitter),
        facebook: sanitizeOptionalString(formData.socialMedia?.facebook),
        instagram: sanitizeOptionalString(formData.socialMedia?.instagram),
        github: sanitizeOptionalString(formData.socialMedia?.github),
      },
      isPublic: !!formData.isPublic,
    };

    if (!payload.foundedYear) {
      delete payload.foundedYear;
    }

    Object.keys(payload.contactInfo.address).forEach((key) => {
      if (!payload.contactInfo.address[key]) {
        delete payload.contactInfo.address[key];
      }
    });
    if (Object.keys(payload.contactInfo.address).length === 0) {
      delete payload.contactInfo.address;
    }

    Object.keys(payload.socialMedia).forEach((key) => {
      if (!payload.socialMedia[key]) {
        delete payload.socialMedia[key];
      }
    });
    if (Object.keys(payload.socialMedia).length === 0) {
      delete payload.socialMedia;
    }

    Object.keys(payload.headquarters).forEach((key) => {
      if (!payload.headquarters[key]) {
        delete payload.headquarters[key];
      }
    });

    try {
      setSaving(true);
      const response = await fetchAPI('/api/company-profiles', 'POST', payload, token);
      if (response.success) {
        setProfile(response.data);
        setFormData(response.data);
        setEditing(false);
        alert('Company profile saved successfully!');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Failed to save profile: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleArrayInput = (field, value) => {
    const items = value.split(',').map(item => item.trim()).filter(Boolean);
    setFormData({ ...formData, [field]: items });
  };

  if (loading && !profile) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="text-center">Loading company profile...</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Company Profile</h2>
        <div className="space-x-2">
          {!editing ? (
            <button
              onClick={() => setEditing(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              {profile ? 'Edit Profile' : 'Create Profile'}
            </button>
          ) : (
            <div className="space-x-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          )}
        </div>
      </div>

      {!editing && profile ? (
        // Display Mode
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-3">Company Information</h3>
              <div className="space-y-2">
                <div><strong>Company Name:</strong> {profile.companyName}</div>
                <div><strong>Industry:</strong> {profile.industry}</div>
                <div><strong>Company Size:</strong> {profile.companySize}</div>
                {profile.foundedYear && <div><strong>Founded:</strong> {profile.foundedYear}</div>}
                {profile.website && (
                  <div><strong>Website:</strong> 
                    <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline ml-1">
                      {profile.website}
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-3">Location</h3>
              <div className="space-y-2">
                {profile.headquarters?.city && <div><strong>City:</strong> {profile.headquarters.city}</div>}
                {profile.headquarters?.state && <div><strong>State:</strong> {profile.headquarters.state}</div>}
                {profile.headquarters?.country && <div><strong>Country:</strong> {profile.headquarters.country}</div>}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-3">Description</h3>
            <p className="text-gray-700">{profile.companyDescription}</p>
          </div>

          {profile.techStack && profile.techStack.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3">Tech Stack</h3>
              <div className="flex flex-wrap gap-2">
                {profile.techStack.map((tech, index) => (
                  <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {profile.benefits && profile.benefits.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3">Benefits</h3>
              <ul className="list-disc list-inside space-y-1">
                {profile.benefits.map((benefit, index) => (
                  <li key={index} className="text-gray-700">{benefit}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 className="text-lg font-semibold mb-3">Work Culture</h3>
            <div className="flex flex-wrap gap-2">
              {profile.workCulture?.remote && <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">Remote</span>}
              {profile.workCulture?.hybrid && <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">Hybrid</span>}
              {profile.workCulture?.onsite && <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">On-site</span>}
              {profile.workCulture?.flexibleHours && <span className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm">Flexible Hours</span>}
            </div>
          </div>
        </div>
      ) : (
        // Edit Mode
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-1">Company Name *</label>
              <input
                type="text"
                value={formData.companyName}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                className="w-full p-2 border rounded"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Industry *</label>
              <select
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                className="w-full p-2 border rounded"
                required
              >
                {industries.map(industry => (
                  <option key={industry} value={industry}>{industry}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Company Size *</label>
              <select
                value={formData.companySize}
                onChange={(e) => setFormData({ ...formData, companySize: e.target.value })}
                className="w-full p-2 border rounded"
                required
              >
                {companySizes.map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Founded Year</label>
              <input
                type="number"
                min="1800"
                max={new Date().getFullYear()}
                value={formData.foundedYear}
                onChange={(e) => setFormData({ ...formData, foundedYear: e.target.value })}
                className="w-full p-2 border rounded"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Website</label>
              <input
                type="url"
                value={formData.website}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="https://example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">LinkedIn URL</label>
              <input
                type="url"
                value={formData.linkedinUrl}
                onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="https://linkedin.com/company/yourcompany"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Company Description *</label>
            <textarea
              value={formData.companyDescription}
              onChange={(e) => setFormData({ ...formData, companyDescription: e.target.value })}
              className="w-full p-2 border rounded h-32"
              required
              placeholder="Describe your company, mission, and what makes it unique..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">City</label>
              <input
                type="text"
                value={formData.headquarters?.city || ''}
                onChange={(e) => setFormData({ 
                  ...formData, 
                  headquarters: { ...formData.headquarters, city: e.target.value }
                })}
                className="w-full p-2 border rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">State</label>
              <input
                type="text"
                value={formData.headquarters?.state || ''}
                onChange={(e) => setFormData({ 
                  ...formData, 
                  headquarters: { ...formData.headquarters, state: e.target.value }
                })}
                className="w-full p-2 border rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Country *</label>
              <input
                type="text"
                value={formData.headquarters?.country || ''}
                onChange={(e) => setFormData({ 
                  ...formData, 
                  headquarters: { ...formData.headquarters, country: e.target.value }
                })}
                className="w-full p-2 border rounded"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tech Stack</label>
            <input
              type="text"
              value={formData.techStack?.join(', ') || ''}
              onChange={(e) => handleArrayInput('techStack', e.target.value)}
              className="w-full p-2 border rounded"
              placeholder="JavaScript, React, Node.js, Python (comma separated)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Benefits</label>
            <input
              type="text"
              value={formData.benefits?.join(', ') || ''}
              onChange={(e) => handleArrayInput('benefits', e.target.value)}
              className="w-full p-2 border rounded"
              placeholder="Health insurance, Flexible hours, Remote work (comma separated)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-3">Work Culture</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.workCulture?.remote || false}
                  onChange={(e) => setFormData({
                    ...formData,
                    workCulture: { ...formData.workCulture, remote: e.target.checked }
                  })}
                  className="mr-2"
                />
                Remote Work
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.workCulture?.hybrid || false}
                  onChange={(e) => setFormData({
                    ...formData,
                    workCulture: { ...formData.workCulture, hybrid: e.target.checked }
                  })}
                  className="mr-2"
                />
                Hybrid
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.workCulture?.onsite || false}
                  onChange={(e) => setFormData({
                    ...formData,
                    workCulture: { ...formData.workCulture, onsite: e.target.checked }
                  })}
                  className="mr-2"
                />
                On-site
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.workCulture?.flexibleHours || false}
                  onChange={(e) => setFormData({
                    ...formData,
                    workCulture: { ...formData.workCulture, flexibleHours: e.target.checked }
                  })}
                  className="mr-2"
                />
                Flexible Hours
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Contact Email *</label>
            <input
              type="email"
              value={formData.contactInfo?.email || ''}
              onChange={(e) => setFormData({
                ...formData,
                contactInfo: { ...formData.contactInfo, email: e.target.value }
              })}
              className="w-full p-2 border rounded"
              required
            />
          </div>

          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.isPublic}
                onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
                className="mr-2"
              />
              Make profile public (visible to candidates)
            </label>
          </div>
        </form>
      )}
    </div>
  );
};

export default CompanyProfile;
