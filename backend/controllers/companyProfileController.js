import CompanyProfile from "../models/CompanyProfile.js";

// Create or update company profile
export const createOrUpdateCompanyProfile = async (req, res) => {
  console.log('🏢 Company profile save request received');
  console.log('Request body:', JSON.stringify(req.body, null, 2));
  console.log('Recruiter ID:', req.recruiter?._id);

  try {
    const recruiterId = req.recruiter._id;
    
    if (!recruiterId) {
      console.log('❌ No recruiter ID found');
      return res.status(401).json({
        success: false,
        message: "Recruiter authentication required"
      });
    }

    const profileData = {
      ...req.body,
      recruiterId
    };

    console.log('📝 Profile data to save:', JSON.stringify(profileData, null, 2));

    // Check if profile already exists
    let profile = await CompanyProfile.findOne({ recruiterId });
    console.log('🔍 Existing profile found:', !!profile);

    if (profile) {
      // Update existing profile
      console.log('🔄 Updating existing profile...');
      profile = await CompanyProfile.findOneAndUpdate(
        { recruiterId },
        profileData,
        { new: true, runValidators: true }
      );
      console.log('✅ Profile updated successfully');
      res.json({
        success: true,
        message: "Company profile updated successfully",
        data: profile
      });
    } else {
      // Create new profile
      console.log('🆕 Creating new profile...');
      profile = new CompanyProfile(profileData);
      await profile.save();
      console.log('✅ Profile created successfully');
      res.status(201).json({
        success: true,
        message: "Company profile created successfully",
        data: profile
      });
    }
  } catch (error) {
    console.error('❌ Company profile creation/update error:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(400).json({
      success: false,
      message: "Failed to save company profile",
      error: error.message,
      details: error.name === 'ValidationError' ? error.errors : undefined
    });
  }
};

// Get recruiter's company profile
export const getMyCompanyProfile = async (req, res) => {
  try {
    const recruiterId = req.recruiter._id;
    const profile = await CompanyProfile.findOne({ recruiterId });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found"
      });
    }

    res.json({
      success: true,
      data: profile
    });
  } catch (error) {
    console.error('Get company profile error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to get company profile",
      error: error.message
    });
  }
};

// Get public company profile by ID
export const getCompanyProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await CompanyProfile.findById(id);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found"
      });
    }

    // Return public profile only
    res.json({
      success: true,
      data: profile.getPublicProfile()
    });
  } catch (error) {
    console.error('Get public company profile error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to get company profile",
      error: error.message
    });
  }
};

// Get all public company profiles
export const getAllCompanyProfiles = async (req, res) => {
  try {
    const { 
      industry, 
      companySize, 
      search, 
      page = 1, 
      limit = 10,
      verified 
    } = req.query;

    let query = { isPublic: true };

    // Add filters
    if (industry) query.industry = industry;
    if (companySize) query.companySize = companySize;
    if (verified !== undefined) query.isVerified = verified === 'true';

    let profiles;
    
    if (search) {
      // Text search
      profiles = await CompanyProfile.searchCompanies(search)
        .where(query)
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .select('companyName companyDescription industry companySize foundedYear headquarters companyLogo isVerified');
    } else {
      // Regular query
      profiles = await CompanyProfile.find(query)
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .sort({ createdAt: -1 })
        .select('companyName companyDescription industry companySize foundedYear headquarters companyLogo isVerified');
    }

    const total = await CompanyProfile.countDocuments(query);

    res.json({
      success: true,
      data: {
        profiles,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get all company profiles error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to get company profiles",
      error: error.message
    });
  }
};

// Delete company profile
export const deleteCompanyProfile = async (req, res) => {
  try {
    const recruiterId = req.recruiter._id;
    const profile = await CompanyProfile.findOne({ recruiterId });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found"
      });
    }

    await CompanyProfile.findByIdAndDelete(profile._id);

    res.json({
      success: true,
      message: "Company profile deleted successfully"
    });
  } catch (error) {
    console.error('Delete company profile error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to delete company profile",
      error: error.message
    });
  }
};

// Get company statistics
export const getCompanyStats = async (req, res) => {
  try {
    const recruiterId = req.recruiter._id;

    // Get company profile
    const profile = await CompanyProfile.findOne({ recruiterId });
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found"
      });
    }

    res.json({
      success: true,
      data: {
        profile: profile.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Get company stats error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to get company statistics",
      error: error.message
    });
  }
};
