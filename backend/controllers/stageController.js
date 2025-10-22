// backend/controllers/stageController.js
import Application from "../models/Application.js";

/**
 * updateStage:
 * Recruiter updates application stage & status for a candidate/job.
 * body: { candidateId, jobId, stage, status, tip (optional) }
 */
export const updateStage = async (req, res) => {
  try {
    const { candidateId, jobId, stage, status, tip } = req.body;
    if (!candidateId || !jobId || !stage) return res.status(400).json({ message: "candidateId, jobId and stage required" });

    const application = await Application.findOne({ candidateId, jobId });
    if (!application) return res.status(404).json({ message: "Application not found" });

    // Validate stage string
    const validStages = ["Application", "Aptitude", "Technical", "HR", "Final"];
    if (!validStages.includes(stage)) return res.status(400).json({ message: "Invalid stage" });

    application.stage = stage;
    if (status) {
      // status might be "In Progress" or "Completed"
      // we also toggle stageStatus booleans based on stage
      switch (stage) {
        case "Application":
          application.stageStatus.applicationSelection = status === "Completed" || status === "In Progress";
          break;
        case "Aptitude":
          application.stageStatus.aptitudeTest = status === "Completed" || status === "In Progress";
          break;
        case "Technical":
          application.stageStatus.technicalTest = status === "Completed" || status === "In Progress";
          break;
        case "HR":
          application.stageStatus.hrInterview = status === "Completed" || status === "In Progress";
          break;
        case "Final":
          application.stageStatus.finalSelection = status === "Completed" || status === "In Progress";
          break;
      }
    }

    if (tip) {
      application.tips.push({ message: tip, from: req.recruiter?.companyName || "recruiter" });
    }

    // If stage is Final and status Completed, mark selected
    if (stage === "Final" && status === "Completed") {
      application.status = "Selected";
    }

    await application.save();
    res.status(200).json({ message: "Application stage updated", application });
  } catch (err) {
    console.error("updateStage error:", err);
    res.status(500).json({ message: err.message });
  }
};
