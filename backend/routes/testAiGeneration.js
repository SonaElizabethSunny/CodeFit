import express from "express";

const router = express.Router();

// Working AI generation endpoint
router.post("/generate", async (req, res) => {
  try {
    console.log('=== AI Generation Request ===');
    console.log('Request body:', req.body);

    // Set JSON headers
    res.setHeader('Content-Type', 'application/json');

    const {
      jobId = "default",
      numQuestions = 3,
      difficulty = 'medium',
      languages = ['javascript'],
      topics = ['arrays', 'loops']
    } = req.body;

    // Mock response that matches the expected format
    const mockResponse = {
      success: true,
      test: {
        title: `${languages.join('/')} ${topics.join(' & ')} Challenge`,
        description: `AI-generated test covering ${topics.join(', ')} with ${difficulty} difficulty`,
        questions: []
      }
    };

    // Generate mock questions
    for (let i = 0; i < numQuestions; i++) {
      const questionTemplates = [
        {
          title: "Array Reversal",
          description: "Write a function to reverse an array.\n\nExample:\nInput: [1, 2, 3, 4, 5]\nOutput: [5, 4, 3, 2, 1]"
        },
        {
          title: "Sum of Elements",
          description: "Write a function to calculate the sum of all elements in an array.\n\nExample:\nInput: [1, 2, 3, 4, 5]\nOutput: 15"
        },
        {
          title: "Find Maximum",
          description: "Write a function to find the maximum element in an array.\n\nExample:\nInput: [1, 5, 3, 9, 2]\nOutput: 9"
        }
      ];

      const template = questionTemplates[i % questionTemplates.length];
      
      mockResponse.test.questions.push({
        title: template.title + (i > 0 ? ` ${i + 1}` : ''),
        description: template.description,
        type: 'coding',
        difficulty: difficulty,
        allowedLanguages: languages,
        points: 5,
        timeLimitSeconds: 600,
        testCases: [
          {
            input: "[1, 2, 3, 4, 5]",
            expectedOutput: "[5, 4, 3, 2, 1]",
            isHidden: false,
            weight: 1
          }
        ],
        starterCode: {
          javascript: "function solve(input) {\n    // Your code here\n    return input;\n}",
          python: "def solve(input):\n    # Your code here\n    return input"
        },
        tags: topics
      });
    }

    console.log('Sending mock response');
    res.json(mockResponse);

  } catch (error) {
    console.error('Error in AI generation:', error);
    res.status(500).json({
      success: false,
      message: "AI generation failed: " + error.message
    });
  }
});

export default router;
