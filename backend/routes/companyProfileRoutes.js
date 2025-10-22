import express from "express";
import {
  createOrUpdateCompanyProfile,
  getMyCompanyProfile,
  getCompanyProfile,
  getAllCompanyProfiles,
  deleteCompanyProfile,
  getCompanyStats
} from "../controllers/companyProfileController.js";
import { protectRecruiter } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getAllCompanyProfiles); // Get all public company profiles
router.get("/:id", getCompanyProfile); // Get public company profile by ID

// Protected routes (Recruiter only)
router.post("/", protectRecruiter, createOrUpdateCompanyProfile); // Create/update company profile
router.get("/my/profile", protectRecruiter, getMyCompanyProfile); // Get my company profile
router.put("/", protectRecruiter, createOrUpdateCompanyProfile); // Update company profile
router.delete("/", protectRecruiter, deleteCompanyProfile); // Delete company profile
router.get("/my/stats", protectRecruiter, getCompanyStats); // Get company statistics

export default router;
