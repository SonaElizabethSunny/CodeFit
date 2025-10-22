import ManualTest from "../models/ManualTest.js";
import TestSubmission from "../models/TestSubmission.js";
import Candidate from "../models/Candidate.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import multer from "multer";
import csv from "csv-parser";
import fs from "fs";
import path from "path";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer for CSV uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/csv');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || path.extname(file.originalname).toLowerCase() === '.csv') {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

// CSV Upload and Parse
export const uploadCSV = [
  upload.single('csvFile'),
  async (req, res) => {
    try {
      console.log('=== CSV Upload request received ===');
      console.log('File:', req.file);
      console.log('User:', req.user);
      console.log('Body:', req.body);
      console.log('Headers:', req.headers);
      
      if (!req.file) {
        console.log('No file uploaded');
        return res.status(400).json({
          success: false,
          message: "No CSV file uploaded"
        });
      }

      console.log('Processing CSV file:', req.file.filename);

      const filePath = req.file.path;
      const questions = [];
      const errors = [];

      // Parse CSV file
      await new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
          .pipe(csv())
          .on('data', (row, index) => {
            try {
              // Support multiple CSV formats
              let question = {};
              
              // Format 1: Your format (QuestionID, Topic, Difficulty, Question, OptionA, OptionB, OptionC, OptionD, CorrectAnswer)
              if (row.Question && row.OptionA && row.OptionB && row.OptionC && row.OptionD && row.CorrectAnswer) {
                console.log('Processing row with your format:', row);
                question = {
                  title: row.Question.trim(),
                  description: row.Question.trim(), // Using question as description too
                  type: 'MCQ', // Assuming MCQ for this format
                  marks: 1 // Default marks
                };
                
                // Add MCQ specific fields
                question.options = {
                  A: row.OptionA.trim(),
                  B: row.OptionB.trim(),
                  C: row.OptionC.trim(),
                  D: row.OptionD.trim()
                };
                
                // Handle correct answer - match with option text or letter
                const correctAnswerText = row.CorrectAnswer.trim();
                const optionA = row.OptionA.trim();
                const optionB = row.OptionB.trim();
                const optionC = row.OptionC.trim();
                const optionD = row.OptionD.trim();
                
                // Check if correct answer matches any option text
                if (correctAnswerText.toLowerCase() === optionA.toLowerCase()) {
                  question.correctAnswer = 'A';
                } else if (correctAnswerText.toLowerCase() === optionB.toLowerCase()) {
                  question.correctAnswer = 'B';
                } else if (correctAnswerText.toLowerCase() === optionC.toLowerCase()) {
                  question.correctAnswer = 'C';
                } else if (correctAnswerText.toLowerCase() === optionD.toLowerCase()) {
                  question.correctAnswer = 'D';
                } else if (['a', 'b', 'c', 'd'].includes(correctAnswerText.toLowerCase())) {
                  // If it's already A, B, C, or D
                  question.correctAnswer = correctAnswerText.toUpperCase();
                } else {
                  // Default to A if we can't match
                  console.log(`Warning: Could not match correct answer "${correctAnswerText}" with any option. Defaulting to A.`);
                  question.correctAnswer = 'A';
                }
                
                console.log('Processed question:', question);
                
                // Add optional metadata
                if (row.Topic) question.topic = row.Topic.trim();
                if (row.Difficulty) question.difficulty = row.Difficulty.trim().toLowerCase();
                if (row.QuestionID) question.questionId = row.QuestionID.trim();
              }
              // Format 2: Original format (question_title, question_description, question_type, marks)
              else if (row.question_title && row.question_description && row.question_type && row.marks) {
                question = {
                  title: row.question_title.trim(),
                  description: row.question_description.trim(),
                  type: row.question_type.trim().toUpperCase(),
                  marks: parseInt(row.marks)
                };
              }
              else {
                console.log('Row does not match any format:', row);
                console.log('Available keys:', Object.keys(row));
                errors.push(`Row ${index + 2}: Missing required fields. Expected either (Question, OptionA-D, CorrectAnswer) or (question_title, question_description, question_type, marks). Found keys: ${Object.keys(row).join(', ')}`);
                return;
              }

              // Validate question type
              if (!['MCQ', 'CODING', 'DESCRIPTIVE'].includes(question.type)) {
                console.log(`Row ${index + 2}: Invalid question type "${question.type}", setting to MCQ`);
                question.type = 'MCQ'; // Default to MCQ
              }

              // Validate marks
              if (isNaN(question.marks) || question.marks < 1) {
                console.log(`Row ${index + 2}: Invalid marks "${question.marks}", setting to 1`);
                question.marks = 1; // Default to 1
              }

              // Handle MCQ specific fields (for original format)
              if (question.type === 'MCQ' && !question.options) {
                const options = {
                  A: row.optionA?.trim() || '',
                  B: row.optionB?.trim() || '',
                  C: row.optionC?.trim() || '',
                  D: row.optionD?.trim() || ''
                };

                const correctAnswer = row.correct_answer?.trim().toUpperCase();

                if (!options.A || !options.B || !options.C || !options.D) {
                  errors.push(`Row ${index + 2}: MCQ questions must have all four options (A, B, C, D)`);
                  return;
                }

                if (!['A', 'B', 'C', 'D'].includes(correctAnswer)) {
                  errors.push(`Row ${index + 2}: Correct answer must be A, B, C, or D`);
                  return;
                }

                question.options = options;
                question.correctAnswer = correctAnswer;
              }
              
              // Validate MCQ questions have proper format
              if (question.type === 'MCQ') {
                if (!question.options || !question.options.A || !question.options.B || !question.options.C || !question.options.D) {
                  errors.push(`Row ${index + 2}: MCQ questions must have all four options (A, B, C, D)`);
                  return;
                }

                // Ensure correct answer is set and valid
                if (!question.correctAnswer) {
                  console.log(`Row ${index + 2}: No correct answer set, defaulting to A`);
                  question.correctAnswer = 'A';
                }

                const correctAnswer = question.correctAnswer.toString().toUpperCase();
                if (!['A', 'B', 'C', 'D'].includes(correctAnswer)) {
                  console.log(`Row ${index + 2}: Invalid correct answer "${question.correctAnswer}", defaulting to A`);
                  question.correctAnswer = 'A';
                } else {
                  question.correctAnswer = correctAnswer;
                }
                
                console.log(`Row ${index + 2}: Final correct answer set to ${question.correctAnswer}`);
              }

              // Handle Coding specific fields
              if (question.type === 'CODING') {
                question.constraints = row.constraints || '';
                question.sampleInput = row.sample_input || '';
                question.sampleOutput = row.sample_output || '';
                question.timeLimit = parseInt(row.time_limit) || 30;
                
                // Parse allowed languages
                const languages = row.allowed_languages ? 
                  row.allowed_languages.split(',').map(lang => lang.trim().toLowerCase()) : 
                  ['python', 'javascript'];
                
                question.allowedLanguages = languages.filter(lang => 
                  ['python', 'javascript', 'java', 'cpp', 'c'].includes(lang)
                );

                if (question.allowedLanguages.length === 0) {
                  question.allowedLanguages = ['python', 'javascript'];
                }
              }

              questions.push(question);

            } catch (error) {
              errors.push(`Row ${index + 2}: Error processing row - ${error.message}`);
            }
          })
          .on('end', resolve)
          .on('error', reject);
      });

      // Clean up uploaded file
      fs.unlinkSync(filePath);

      console.log('CSV processing completed:');
      console.log('Questions found:', questions.length);
      console.log('Errors found:', errors.length);
      console.log('Errors:', errors);

      if (errors.length > 0 && questions.length === 0) {
        console.log('Returning error response due to no questions and errors present');
        return res.status(400).json({
          success: false,
          message: "CSV parsing failed",
          errors: errors
        });
      }

      res.json({
        success: true,
        message: `Successfully parsed ${questions.length} questions from CSV`,
        data: {
          questions: questions,
          errors: errors.length > 0 ? errors : null,
          totalQuestions: questions.length,
          totalErrors: errors.length
        }
      });

    } catch (error) {
      console.error('CSV upload error:', error);
      console.error('Error stack:', error.stack);
      
      // Clean up file if it exists
      if (req.file && fs.existsSync(req.file.path)) {
        try {
          fs.unlinkSync(req.file.path);
          console.log('Cleaned up uploaded file');
        } catch (cleanupError) {
          console.error('Failed to cleanup file:', cleanupError);
        }
      }
      
      res.status(500).json({
        success: false,
        message: "Failed to upload CSV file: " + error.message,
        error: error.message
      });
    }
  }
];

// Create Test Manually
export const createManualTest = async (req, res) => {
  try {
    const {
      title,
      description,
      duration,
      questions = [],
      codingQuestions = [],
      instructions,
      settings = {},
      status = 'draft'
    } = req.body;

    // Handle both authenticated and test scenarios
    const recruiterId = req.user?.id || '507f1f77bcf86cd799439011'; // Default test ID

    // Validate required fields
    if (!title || !description || !duration) {
      return res.status(400).json({
        success: false,
        message: "Title, description, and duration are required"
      });
    }

    if (questions.length === 0 && codingQuestions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one question is required"
      });
    }

    // Validate questions
    const questionErrors = validateQuestions(questions);
    const codingQuestionErrors = validateCodingQuestions(codingQuestions);

    if (questionErrors.length > 0 || codingQuestionErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Question validation failed",
        errors: [...questionErrors, ...codingQuestionErrors]
      });
    }

    // Create new test
    console.log('Creating ManualTest with data:', {
      title,
      description,
      recruiterId,
      duration,
      questions: questions.length,
      codingQuestions: codingQuestions.length,
      instructions,
      settings,
      status
    });

    const newTest = new ManualTest({
      title,
      description,
      recruiterId,
      duration,
      questions,
      codingQuestions,
      instructions,
      settings,
      status
    });

    console.log('About to save ManualTest...');
    await newTest.save();
    console.log('ManualTest saved successfully');

    res.status(201).json({
      success: true,
      message: "Test created successfully",
      data: {
        testId: newTest._id,
        test: newTest
      }
    });

  } catch (error) {
    console.error('Create manual test error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to create test",
      error: error.message
    });
  }
};

// Get Test Details
export const getTest = async (req, res) => {
  try {
    const { id } = req.params;
    const test = await ManualTest.findById(id);
    
    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found"
      });
    }

    res.json({
      success: true,
      data: test
    });
  } catch (error) {
    console.error('Get test error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to get test",
      error: error.message
    });
  }
};

// Get Recruiter's Tests
export const getRecruiterTests = async (req, res) => {
  try {
    const recruiterId = req.recruiter?._id || req.user?.id;
    console.log('🔍 Fetching tests for recruiter:', recruiterId);
    
    if (!recruiterId) {
      return res.status(401).json({
        success: false,
        message: "Recruiter authentication required"
      });
    }

    const tests = await ManualTest.findByRecruiter(recruiterId);
    console.log('📋 Found tests:', tests.length);

    res.json({
      success: true,
      data: tests
    });

  } catch (error) {
    console.error('Get recruiter tests error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch tests",
      error: error.message
    });
  }
};

// Assign Test to Candidates
export const assignTest = async (req, res) => {
  try {
    const { testId, candidateIds } = req.body;
    const recruiterId = req.user.id;

    if (!testId || !candidateIds || candidateIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Test ID and candidate IDs are required"
      });
    }

    const test = await ManualTest.findOne({ _id: testId, recruiterId });
    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found or unauthorized"
      });
    }

    // Verify candidates exist
    const candidates = await Candidate.find({ _id: { $in: candidateIds } });
    if (candidates.length !== candidateIds.length) {
      return res.status(400).json({
        success: false,
        message: "Some candidates not found"
      });
    }

    // Assign test to candidates
    const assignmentPromises = candidateIds.map(candidateId => 
      test.assignToCandidate(candidateId)
    );

    await Promise.all(assignmentPromises);

    res.json({
      success: true,
      message: `Test assigned to ${candidateIds.length} candidates`,
      data: {
        testId: test._id,
        assignedCount: candidateIds.length
      }
    });

  } catch (error) {
    console.error('Assign test error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to assign test",
      error: error.message
    });
  }
};

// Submit Test (Candidate)
export const submitTest = async (req, res) => {
  try {
    const { testId, responses = [], codeSubmissions = [] } = req.body;
    const candidateId = req.user.id;

    if (!testId) {
      return res.status(400).json({
        success: false,
        message: "Test ID is required"
      });
    }

    // Find existing submission or create new one
    let submission = await TestSubmission.findOne({ testId, candidateId });
    
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Test submission not found. Please start the test first."
      });
    }

    // Get test details for validation
    const test = await ManualTest.findById(testId);
    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found"
      });
    }

    // Process MCQ responses
    const processedResponses = responses.map(response => {
      const question = test.questions.id(response.questionId);
      if (!question) return response;

      const processedResponse = {
        ...response,
        questionType: question.type
      };

      // Auto-grade MCQ questions
      if (question.type === 'MCQ') {
        processedResponse.isCorrect = response.answer === question.correctAnswer;
        processedResponse.marksObtained = processedResponse.isCorrect ? question.marks : 0;
      } else {
        // Descriptive questions need manual grading
        processedResponse.marksObtained = 0;
      }

      return processedResponse;
    });

    // Update submission
    submission.responses = processedResponses;
    submission.codeSubmissions = codeSubmissions;
    submission.totalPossibleMarks = test.totalMarks;
    
    await submission.submitTest();

    // Update test assignment status
    const assignment = test.assignedCandidates.find(
      a => a.candidateId.toString() === candidateId.toString()
    );
    if (assignment) {
      assignment.status = 'submitted';
      await test.save();
    }

    // Persist results to related job/application if applicable
    if (test.jobId) {
      await Application.findOneAndUpdate(
        { jobId: test.jobId, candidateId },
        {
          $push: {
            testResults: {
              testId,
              type: 'aptitude',
              score: submission.totalMarksObtained,
              maxScore: submission.totalPossibleMarks,
              percentage: submission.percentage,
              submittedAt: new Date()
            }
          },
          $set: {
            "stageStatus.aptitudeTest": true
          }
        }
      );

      await Job.updateOne(
        { _id: test.jobId, "applicants.candidate": candidateId },
        {
          $set: {
            "applicants.$.aptitudeScore": submission.totalMarksObtained,
            "applicants.$.aptitudeMaxScore": submission.totalPossibleMarks
          }
        }
      );
    }

    res.json({
      success: true,
      message: "Test submitted successfully",
      data: {
        submissionId: submission._id,
        totalMarksObtained: submission.totalMarksObtained,
        percentage: submission.percentage,
        passed: submission.passed
      }
    });

  } catch (error) {
    console.error('Submit test error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to submit test",
      error: error.message
    });
  }
};

// Delete Test
export const deleteTest = async (req, res) => {
  try {
    const { testId } = req.params;
    const recruiterId = req.user?.id;

    console.log('Deleting test:', testId, 'for recruiter:', recruiterId);

    // Find and delete the test
    const deletedTest = await ManualTest.findOneAndDelete({
      _id: testId,
      recruiterId: recruiterId
    });

    if (!deletedTest) {
      return res.status(404).json({
        success: false,
        message: "Test not found or you don't have permission to delete it"
      });
    }

    console.log('Test deleted successfully:', deletedTest.title);

    res.json({
      success: true,
      message: "Test deleted successfully",
      data: {
        deletedTestId: testId,
        testTitle: deletedTest.title
      }
    });

  } catch (error) {
    console.error('Delete test error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to delete test",
      error: error.message
    });
  }
};

// Helper function to validate questions
function validateQuestions(questions) {
  const errors = [];

  questions.forEach((question, index) => {
    if (!question.title || !question.description || !question.type || !question.marks) {
      errors.push(`Question ${index + 1}: Missing required fields`);
      return;
    }

    if (!['MCQ', 'Descriptive'].includes(question.type)) {
      errors.push(`Question ${index + 1}: Invalid question type`);
    }

    if (question.type === 'MCQ') {
      if (!question.options || !question.options.A || !question.options.B || 
          !question.options.C || !question.options.D) {
        errors.push(`Question ${index + 1}: MCQ must have all four options`);
      }

      if (!question.correctAnswer || !['A', 'B', 'C', 'D'].includes(question.correctAnswer)) {
        errors.push(`Question ${index + 1}: MCQ must have a valid correct answer (A, B, C, or D)`);
      }
    }

    if (isNaN(question.marks) || question.marks < 1) {
      errors.push(`Question ${index + 1}: Marks must be a positive number`);
    }
  });

  return errors;
}

// Helper function to validate coding questions
function validateCodingQuestions(codingQuestions) {
  const errors = [];

  codingQuestions.forEach((question, index) => {
    if (!question.title || !question.description || !question.points) {
      errors.push(`Coding Question ${index + 1}: Missing required fields`);
      return;
    }

    if (isNaN(question.points) || question.points < 1) {
      errors.push(`Coding Question ${index + 1}: Points must be a positive number`);
    }

    if (question.allowedLanguages && question.allowedLanguages.length === 0) {
      errors.push(`Coding Question ${index + 1}: At least one programming language must be allowed`);
    }
  });

  return errors;
}

export { upload };
