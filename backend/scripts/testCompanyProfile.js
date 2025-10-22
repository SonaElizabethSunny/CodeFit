import mongoose from 'mongoose';
import dotenv from 'dotenv';
import CompanyProfile from '../models/CompanyProfile.js';

dotenv.config();

const testCompanyProfile = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Test creating a company profile
    const testProfile = {
      recruiterId: new mongoose.Types.ObjectId(),
      companyName: 'Test Company',
      companyDescription: 'This is a test company description',
      industry: 'Technology',
      companySize: '1-10 employees',
      foundedYear: 2020,
      headquarters: {
        city: 'Test City',
        state: 'Test State',
        country: 'Test Country'
      },
      website: 'www.microsoft.com',
      linkedinUrl: 'https://www.linkedin.com/company/microsoft',
      contactInfo: {
        email: 'test@company.com'
      },
      isPublic: true
    };

    console.log('Creating test company profile...');
    const profile = new CompanyProfile(testProfile);
    await profile.save();
    console.log('✅ Company profile created successfully:', profile._id);

    // Clean up
    await CompanyProfile.findByIdAndDelete(profile._id);
    console.log('✅ Test profile cleaned up');

    console.log('🎉 Company profile model test passed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Company profile test failed:', error);
    console.error('Error details:', error.message);
    process.exit(1);
  }
};

testCompanyProfile();
