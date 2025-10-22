import Test from "../models/Test.js";
import TestAssignment from "../models/TestAssignment.js";
import TestSession from "../models/TestSession.js";
import TestResult from "../models/TestResult.js";
import QuestionBank from "../models/QuestionBank.js";
import multer from "multer";
import csv from "csv-parser";
import AdmZip from "adm-zip";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto-js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from 'url';
import OpenAI from "openai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/tests');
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
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.csv', '.json', '.zip'];
    const fileExt = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(fileExt)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV, JSON, and ZIP files are allowed.'));
    }
  }
});

// File upload endpoint
export const uploadQuestions = async (req, res) => {
  try {
    const { recruiterId, jobId } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    let questions = [];
    const fileExt = path.extname(file.originalname).toLowerCase();

    switch (fileExt) {
      case '.csv':
        questions = await processCsvFile(file.path);
        break;
      case '.json':
        questions = await processJsonFile(file.path);
        break;
      case '.zip':
        questions = await processZipFile(file.path);
        break;
      default:
        throw new Error('Unsupported file type');
    }

    // Clean up uploaded file
    fs.unlinkSync(file.path);

    // Validate questions
    const validatedQuestions = validateQuestions(questions);

    res.json({
      message: "Questions processed successfully",
      questionsCount: validatedQuestions.length,
      questions: validatedQuestions,
      preview: validatedQuestions.slice(0, 3) // Show first 3 for preview
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Process CSV file
async function processCsvFile(filePath) {
  return new Promise((resolve, reject) => {
    const questions = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => {
        try {
          const question = {
            title: row.title || row.Title,
            description: row.description || row.Description,
            type: (row.type || row.Type || 'mcq').toLowerCase(),
            difficulty: (row.difficulty || row.Difficulty || 'medium').toLowerCase(),
            points: parseInt(row.points || row.Points) || 1,
            timeLimitSeconds: parseInt(row.timeLimit || row.TimeLimit) || 300,
            tags: (row.tags || row.Tags || '').split(',').map(tag => tag.trim()).filter(Boolean)
          };

          // Handle different question types
          if (question.type === 'mcq') {
            question.choices = [
              row.choice1 || row.Choice1,
              row.choice2 || row.Choice2,
              row.choice3 || row.Choice3,
              row.choice4 || row.Choice4
            ].filter(Boolean);
            question.correctAnswer = row.correctAnswer || row.CorrectAnswer;
          } else if (question.type === 'coding') {
            question.allowedLanguages = (row.languages || row.Languages || 'javascript,python').split(',').map(lang => lang.trim());
            question.starterCode = {};
            if (row.starterCodeJs) question.starterCode.javascript = row.starterCodeJs;
            if (row.starterCodePy) question.starterCode.python = row.starterCodePy;
            
            // Parse test cases
            question.testCases = [];
            if (row.testCases) {
              try {
                const testCases = JSON.parse(row.testCases);
                question.testCases = testCases.map(tc => ({
                  input: tc.input,
                  expectedOutput: tc.output,
                  isHidden: tc.hidden || false,
                  weight: tc.weight || 1
                }));
              } catch (e) {
                console.warn('Invalid test cases JSON:', row.testCases);
              }
            }
          } else {
            question.correctAnswer = row.correctAnswer || row.CorrectAnswer;
          }

          questions.push(question);
        } catch (error) {
          console.warn('Error processing CSV row:', error, row);
        }
      })
      .on('end', () => resolve(questions))
      .on('error', reject);
  });
}

// Process JSON file
async function processJsonFile(filePath) {
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const data = JSON.parse(fileContent);
  
  // Handle both single question and array of questions
  return Array.isArray(data) ? data : [data];
}

// Process ZIP file
async function processZipFile(filePath) {
  const zip = new AdmZip(filePath);
  const zipEntries = zip.getEntries();
  let allQuestions = [];

  for (const entry of zipEntries) {
    if (entry.entryName.endsWith('.json')) {
      const content = entry.getData().toString('utf8');
      const questions = JSON.parse(content);
      allQuestions = allQuestions.concat(Array.isArray(questions) ? questions : [questions]);
    } else if (entry.entryName.endsWith('.csv')) {
      // Extract CSV to temp file and process
      const tempPath = path.join(__dirname, '../uploads/temp', entry.entryName);
      const tempDir = path.dirname(tempPath);
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      fs.writeFileSync(tempPath, entry.getData());
      const csvQuestions = await processCsvFile(tempPath);
      allQuestions = allQuestions.concat(csvQuestions);
      fs.unlinkSync(tempPath);
    }
  }

  return allQuestions;
}

// Validate questions
function validateQuestions(questions) {
  return questions.filter(q => {
    if (!q.title || !q.description || !q.type) {
      console.warn('Invalid question missing required fields:', q);
      return false;
    }
    
    if (!['coding', 'mcq', 'descriptive', 'fill-blank'].includes(q.type)) {
      console.warn('Invalid question type:', q.type);
      return false;
    }

    if (q.type === 'mcq' && (!q.choices || q.choices.length < 2 || !q.correctAnswer)) {
      console.warn('Invalid MCQ question:', q);
      return false;
    }

    return true;
  });
}

// AI-assisted question generation
export const generateQuestions = async (req, res) => {
  try {
    const {
      recruiterId,
      jobId,
      numQuestions = 5,
      difficulty = 'medium',
      languages = ['javascript', 'python'],
      topics = ['arrays', 'strings'],
      format = 'coding'
    } = req.body;

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ message: "OpenAI API key not configured" });
    }

    const prompt = createGenerationPrompt(numQuestions, difficulty, languages, topics, format);
    
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are an expert technical interviewer creating coding questions. Always respond with valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 4000
    });

    const generatedContent = completion.choices[0].message.content;
    let questions;
    
    try {
      questions = JSON.parse(generatedContent);
    } catch (parseError) {
      // Try to extract JSON from the response
      const jsonMatch = generatedContent.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        questions = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Invalid JSON response from AI');
      }
    }

    // Validate and enhance generated questions
    const validatedQuestions = questions.map(q => ({
      ...q,
      generatedBy: 'ai',
      aiModel: 'gpt-3.5-turbo',
      generationPrompt: prompt,
      createdAt: new Date()
    }));

    res.json({
      message: "Questions generated successfully",
      questionsCount: validatedQuestions.length,
      questions: validatedQuestions,
      generationId: uuidv4() // For tracking this generation session
    });

  } catch (error) {
    console.error('AI generation error:', error);
    res.status(500).json({ 
      message: "Failed to generate questions", 
      error: error.message 
    });
  }
};

// Create generation prompt
function createGenerationPrompt(numQuestions, difficulty, languages, topics, format) {
  return `Generate ${numQuestions} ${difficulty} level ${format} questions for a technical interview.

Requirements:
- Topics: ${topics.join(', ')}
- Programming languages: ${languages.join(', ')}
- Difficulty: ${difficulty}
- Format: ${format}

For each question, provide:
1. title: Clear, concise question title
2. description: Detailed problem description with examples
3. type: "${format}"
4. difficulty: "${difficulty}"
5. allowedLanguages: ${JSON.stringify(languages)}
6. points: Appropriate point value (1-10)
7. timeLimitSeconds: Reasonable time limit (300-1800 seconds)
8. testCases: Array of test cases with input, expectedOutput, isHidden, weight
9. starterCode: Object with starter code for each language
10. tags: Relevant tags array

Return ONLY a valid JSON array of questions. No additional text or formatting.

Example structure:
[
  {
    "title": "Two Sum Problem",
    "description": "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target...",
    "type": "coding",
    "difficulty": "medium",
    "allowedLanguages": ["javascript", "python"],
    "points": 5,
    "timeLimitSeconds": 900,
    "testCases": [
      {
        "input": "[2,7,11,15], 9",
        "expectedOutput": "[0,1]",
        "isHidden": false,
        "weight": 1
      }
    ],
    "starterCode": {
      "javascript": "function twoSum(nums, target) {\\n    // Your code here\\n}",
      "python": "def two_sum(nums, target):\\n    # Your code here\\n    pass"
    },
    "tags": ["arrays", "hash-table", "two-pointers"]
  }
]`;
}

// Get question bank
export const getQuestionBank = async (req, res) => {
  try {
    const { 
      category, 
      type, 
      difficulty, 
      tags, 
      search,
      page = 1, 
      limit = 20 
    } = req.query;

    const filter = { isPublic: true };
    
    if (category) filter.category = category;
    if (type) filter.type = type;
    if (difficulty) filter.difficulty = difficulty;
    if (tags) filter.tags = { $in: tags.split(',') };

    let query = QuestionBank.find(filter);

    if (search) {
      query = query.find({ $text: { $search: search } });
    }

    const questions = await query
      .sort({ 'stats.successRate': -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('createdBy', 'name')
      .exec();

    const total = await QuestionBank.countDocuments(filter);

    res.json({
      questions,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });

  } catch (error) {
    console.error('Question bank error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Create test from question bank
export const createTestFromBank = async (req, res) => {
  try {
    const { questionIds, testMetadata } = req.body;
    const recruiterId = req.recruiter._id;

    // Fetch selected questions
    const selectedQuestions = await QuestionBank.find({
      _id: { $in: questionIds }
    });

    if (selectedQuestions.length !== questionIds.length) {
      return res.status(400).json({ message: "Some questions not found" });
    }

    // Convert question bank questions to test questions
    const testQuestions = selectedQuestions.map(q => ({
      title: q.title,
      description: q.description,
      type: q.type,
      choices: q.choices,
      correctAnswer: q.correctAnswer,
      allowedLanguages: q.allowedLanguages,
      testCases: q.testCases,
      starterCode: q.starterCode,
      points: q.points,
      timeLimitSeconds: q.timeLimitSeconds,
      difficulty: q.difficulty,
      tags: q.tags
    }));

    // Create test
    const test = new Test({
      ...testMetadata,
      questions: testQuestions,
      postedBy: recruiterId,
      totalTimeMinutes: testMetadata.totalTimeMinutes || 
        Math.ceil(testQuestions.reduce((sum, q) => sum + q.timeLimitSeconds, 0) / 60)
    });

    await test.save();

    // Update question usage stats
    await QuestionBank.updateMany(
      { _id: { $in: questionIds } },
      { $inc: { 'stats.timesUsed': 1 } }
    );

    res.status(201).json({
      message: "Test created successfully from question bank",
      test,
      questionsUsed: selectedQuestions.length
    });

  } catch (error) {
    console.error('Create test from bank error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Assign test to candidates
export const assignTest = async (req, res) => {
  try {
    const { testId, jobId, candidateIds, startWindow, endWindow } = req.body;
    const recruiterId = req.recruiter._id;

    // Verify test ownership
    const test = await Test.findOne({ _id: testId, postedBy: recruiterId });
    if (!test) {
      return res.status(404).json({ message: "Test not found or unauthorized" });
    }

    // Create assignments
    const assignments = candidateIds.map(candidateId => ({
      testId,
      candidateId,
      jobId,
      recruiterId,
      startWindow: startWindow ? new Date(startWindow) : new Date(),
      endWindow: endWindow ? new Date(endWindow) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days default
      maxAttempts: test.allowedAttempts
    }));

    const createdAssignments = await TestAssignment.insertMany(assignments);

    // Update test stats
    await Test.findByIdAndUpdate(testId, {
      $inc: { 'stats.totalAssigned': candidateIds.length }
    });

    res.json({
      message: "Test assigned successfully",
      assignmentsCreated: createdAssignments.length,
      assignments: createdAssignments
    });

  } catch (error) {
    console.error('Assign test error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Start test (candidate)
export const startTest = async (req, res) => {
  try {
    const { testId } = req.params;
    const candidateId = req.candidate._id;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Check if candidate is assigned this test
    const assignment = await TestAssignment.findOne({
      testId,
      candidateId,
      status: { $in: ['assigned', 'started'] }
    });

    if (!assignment) {
      return res.status(403).json({ message: "Test not assigned or already completed" });
    }

    // Check time window
    const now = new Date();
    if (assignment.startWindow && now < assignment.startWindow) {
      return res.status(403).json({ message: "Test not yet available" });
    }
    if (assignment.endWindow && now > assignment.endWindow) {
      return res.status(403).json({ message: "Test window has expired" });
    }

    // Check attempts
    if (assignment.attemptsUsed >= assignment.maxAttempts) {
      return res.status(403).json({ message: "Maximum attempts exceeded" });
    }

    // Get test details
    const test = await Test.findById(testId);
    if (!test) {
      return res.status(404).json({ message: "Test not found" });
    }

    // Create or get existing session
    let session = await TestSession.findOne({
      testId,
      candidateId,
      status: 'active'
    });

    if (!session) {
      // Create new session
      const sessionToken = crypto.lib.WordArray.random(32).toString();
      const expiresAt = new Date(Date.now() + test.totalTimeMinutes * 60 * 1000);

      session = new TestSession({
        testId,
        candidateId,
        assignmentId: assignment._id,
        sessionToken,
        expiresAt,
        timeRemaining: test.totalTimeMinutes * 60,
        ipAddress,
        userAgent
      });

      await session.save();

      // Update assignment status
      await TestAssignment.findByIdAndUpdate(assignment._id, {
        status: 'started',
        $inc: { attemptsUsed: 1 },
        $push: { ipAddresses: ipAddress }
      });

      // Update test stats
      await Test.findByIdAndUpdate(testId, {
        $inc: { 'stats.totalStarted': 1 }
      });
    }

    // Prepare test data for candidate (remove correct answers)
    const testForCandidate = {
      ...test.toObject(),
      questions: test.questions.map(q => ({
        _id: q._id,
        title: q.title,
        description: q.description,
        type: q.type,
        choices: q.choices,
        allowedLanguages: q.allowedLanguages,
        starterCode: q.starterCode,
        points: q.points,
        timeLimitSeconds: q.timeLimitSeconds,
        tags: q.tags,
        // Remove correct answers and hidden test cases
        testCases: q.testCases?.filter(tc => !tc.isHidden).map(tc => ({
          input: tc.input,
          expectedOutput: tc.expectedOutput
        }))
      }))
    };

    res.json({
      message: "Test started successfully",
      sessionToken: session.sessionToken,
      test: testForCandidate,
      timeRemaining: session.timeRemaining,
      currentQuestion: session.currentQuestionIndex,
      draftAnswers: session.draftAnswers || {}
    });

  } catch (error) {
    console.error('Start test error:', error);
    res.status(500).json({ message: error.message });
  }
};

export { upload };
