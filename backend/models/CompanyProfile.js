import mongoose from "mongoose";

const companyProfileSchema = new mongoose.Schema({
  recruiterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Recruiter',
    required: true,
    unique: true
  },
  companyName: {
    type: String,
    required: true,
    trim: true
  },
  companyDescription: {
    type: String,
    required: true,
    maxLength: 2000
  },
  industry: {
    type: String,
    required: true,
    enum: [
      'Technology',
      'Healthcare',
      'Finance',
      'Education',
      'Manufacturing',
      'Retail',
      'Consulting',
      'Media & Entertainment',
      'Real Estate',
      'Transportation',
      'Energy',
      'Government',
      'Non-profit',
      'Other'
    ]
  },
  companySize: {
    type: String,
    required: true,
    enum: [
      '1-10 employees',
      '11-50 employees',
      '51-200 employees',
      '201-500 employees',
      '501-1000 employees',
      '1001-5000 employees',
      '5000+ employees'
    ]
  },
  foundedYear: {
    type: Number,
    min: 1800,
    max: new Date().getFullYear()
  },
  headquarters: {
    city: String,
    state: String,
    country: {
      type: String,
      required: true
    }
  },
  website: {
    type: String
    // Temporarily removing validation to debug
    // validate: {
    //   validator: function(v) {
    //     return !v || /^https?:\/\/.+\..+/.test(v);
    //   },
    //   message: 'Please enter a valid website URL'
    // }
  },
  linkedinUrl: {
    type: String
    // Temporarily removing validation to debug
    // validate: {
    //   validator: function(v) {
    //     return !v || /^https?:\/\/(www\.)?linkedin\.com\/(company\/|in\/|pub\/).+/.test(v);
    //   },
    //   message: 'Please enter a valid LinkedIn URL'
    // }
  },
  companyLogo: {
    type: String, // URL to logo image
    validate: {
      validator: function(v) {
        return !v || /^https?:\/\/.+\.(jpg|jpeg|png|gif|svg)$/i.test(v);
      },
      message: 'Please enter a valid image URL'
    }
  },
  benefits: [{
    type: String,
    trim: true
  }],
  techStack: [{
    type: String,
    trim: true
  }],
  companyValues: [{
    type: String,
    trim: true,
    maxLength: 200
  }],
  workCulture: {
    remote: {
      type: Boolean,
      default: false
    },
    hybrid: {
      type: Boolean,
      default: false
    },
    onsite: {
      type: Boolean,
      default: true
    },
    flexibleHours: {
      type: Boolean,
      default: false
    }
  },
  contactInfo: {
    email: {
      type: String,
      required: true,
      validate: {
        validator: function(v) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        },
        message: 'Please enter a valid email address'
      }
    },
    phone: String,
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },
  socialMedia: {
    twitter: String,
    facebook: String,
    instagram: String,
    github: String
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDocuments: [{
    type: String,
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Indexes for better query performance
companyProfileSchema.index({ recruiterId: 1 });
companyProfileSchema.index({ companyName: 'text', companyDescription: 'text' });
companyProfileSchema.index({ industry: 1, companySize: 1 });
companyProfileSchema.index({ isPublic: 1, isVerified: 1 });

// Virtual for company age
companyProfileSchema.virtual('companyAge').get(function() {
  if (this.foundedYear) {
    return new Date().getFullYear() - this.foundedYear;
  }
  return null;
});

// Instance methods
companyProfileSchema.methods.getPublicProfile = function() {
  return {
    _id: this._id,
    companyName: this.companyName,
    companyDescription: this.companyDescription,
    industry: this.industry,
    companySize: this.companySize,
    foundedYear: this.foundedYear,
    headquarters: this.headquarters,
    website: this.website,
    linkedinUrl: this.linkedinUrl,
    companyLogo: this.companyLogo,
    benefits: this.benefits,
    techStack: this.techStack,
    companyValues: this.companyValues,
    workCulture: this.workCulture,
    socialMedia: this.socialMedia,
    isVerified: this.isVerified,
    companyAge: this.companyAge
  };
};

// Static methods
companyProfileSchema.statics.findByIndustry = function(industry) {
  return this.find({ industry, isPublic: true });
};

companyProfileSchema.statics.findBySize = function(companySize) {
  return this.find({ companySize, isPublic: true });
};

companyProfileSchema.statics.searchCompanies = function(searchTerm) {
  return this.find({
    $text: { $search: searchTerm },
    isPublic: true
  }).sort({ score: { $meta: 'textScore' } });
};

const CompanyProfile = mongoose.model('CompanyProfile', companyProfileSchema);

export default CompanyProfile;
