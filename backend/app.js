import express from "express";
import candidateRoutes from "./routes/candidateRoutes.js";
import recruiterRoutes from "./routes/recruiterRoutes.js";

const app = express();
app.use(express.json());

// Candidate routes
app.use("/auth/candidate", candidateRoutes);

// Recruiter routes
app.use("/auth/recruiter", recruiterRoutes);

export default app;
