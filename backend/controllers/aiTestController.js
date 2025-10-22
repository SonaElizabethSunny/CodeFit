import OpenAI from "openai";

// Configure OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// AI-assisted question generation
export const generateQuestions = async (req, res) => {
  try {
    console.log('=== AI Generation Request Started ===');
    console.log('Request body:', req.body);
    
    // Set proper JSON headers
    res.setHeader('Content-Type', 'application/json');
    
    const {
      jobId,
      numQuestions = 3,
      difficulty = 'medium',
      languages = ['javascript'],
      topics = ['arrays', 'loops']
    } = req.body;

    console.log('AI Generation Request:', { jobId, numQuestions, difficulty, languages, topics });

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-proj-your-actual-openai-api-key-here') {
      // Return mock data for testing when API key is not configured
      console.log('Using mock data - OpenAI API key not configured');
      
      const mockQuestions = generateMockQuestions(numQuestions, difficulty, languages, topics);
      
      const response = {
        success: true,
        test: {
          title: `${languages.join('/')} ${topics.join(' & ')} Challenge (Mock)`,
          description: `Mock test covering ${topics.join(', ')} with ${difficulty} difficulty`,
          questions: mockQuestions
        }
      };
      
      return res.json(response);
    }

    const prompt = createGenerationPrompt(numQuestions, difficulty, languages, topics);
    
    console.log('Calling OpenAI API...');
    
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
      max_tokens: 3000
    });

    const generatedContent = completion.choices[0].message.content;
    console.log('OpenAI Response:', generatedContent);
    
    let questions;
    
    try {
      questions = JSON.parse(generatedContent);
    } catch (parseError) {
      console.error('JSON Parse Error:', parseError);
      // Try to extract JSON from the response
      const jsonMatch = generatedContent.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        questions = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Invalid JSON response from AI');
      }
    }

    // Ensure questions is an array
    if (!Array.isArray(questions)) {
      questions = [questions];
    }

    // Create test title
    const testTitle = `${languages.join('/')} ${topics.join(' & ')} Challenge`;

    // Format response according to requirements
    const response = {
      success: true,
      test: {
        title: testTitle,
        description: `AI-generated test covering ${topics.join(', ')} with ${difficulty} difficulty`,
        questions: questions.map(q => ({
          title: q.title,
          description: q.description,
          type: q.type || 'coding',
          difficulty: q.difficulty || difficulty,
          allowedLanguages: q.allowedLanguages || languages,
          points: q.points || 5,
          timeLimitSeconds: q.timeLimitSeconds || 600,
          testCases: q.testCases || [],
          starterCode: q.starterCode || {},
          tags: q.tags || topics
        }))
      }
    };

    console.log('Sending response:', JSON.stringify(response, null, 2));
    console.log('=== AI Generation Request Completed ===');
    
    return res.json(response);

  } catch (error) {
    console.error('AI generation error:', error);
    
    // Ensure we always return JSON
    res.status(500).json({ 
      success: false, 
      message: "AI generation failed: " + error.message 
    });
  }
};

// Create generation prompt
function createGenerationPrompt(numQuestions, difficulty, languages, topics) {
  return `Generate ${numQuestions} ${difficulty} level coding questions for a technical interview.

Requirements:
- Topics: ${topics.join(', ')}
- Programming languages: ${languages.join(', ')}
- Difficulty: ${difficulty}
- Format: coding

For each question, provide:
1. title: Clear, concise question title
2. description: Detailed problem description with examples
3. type: "coding"
4. difficulty: "${difficulty}"
5. allowedLanguages: ${JSON.stringify(languages)}
6. points: Appropriate point value (1-10)
7. timeLimitSeconds: Reasonable time limit (300-1200 seconds)
8. testCases: Array of test cases with input, expectedOutput, isHidden, weight
9. starterCode: Object with starter code for each language
10. tags: Relevant tags array

Return ONLY a valid JSON array of questions. No additional text or formatting.

Example structure:
[
  {
    "title": "Reverse Array",
    "description": "Write a function to reverse a given array.\\n\\nExample:\\nInput: [1, 2, 3, 4, 5]\\nOutput: [5, 4, 3, 2, 1]",
    "type": "coding",
    "difficulty": "${difficulty}",
    "allowedLanguages": ${JSON.stringify(languages)},
    "points": 5,
    "timeLimitSeconds": 600,
    "testCases": [
      {
        "input": "[1, 2, 3, 4, 5]",
        "expectedOutput": "[5, 4, 3, 2, 1]",
        "isHidden": false,
        "weight": 1
      }
    ],
    "starterCode": {
      "javascript": "function reverseArray(arr) {\\n    // Your code here\\n    return arr;\\n}",
      "python": "def reverse_array(arr):\\n    # Your code here\\n    return arr"
    },
    "tags": ${JSON.stringify(topics)}
  }
]`;
}

// Generate mock questions for testing
function generateMockQuestions(numQuestions, difficulty, languages, topics) {
  const mockTemplates = [
    {
      title: "Array Reversal",
      description: "Write a function to reverse an array.\n\nExample:\nInput: [1, 2, 3, 4, 5]\nOutput: [5, 4, 3, 2, 1]",
      testCases: [
        {
          input: "[1, 2, 3, 4, 5]",
          expectedOutput: "[5, 4, 3, 2, 1]",
          isHidden: false,
          weight: 1
        },
        {
          input: "[10, 20, 30]",
          expectedOutput: "[30, 20, 10]",
          isHidden: true,
          weight: 1
        }
      ]
    },
    {
      title: "Sum of Array Elements",
      description: "Write a function to calculate the sum of all elements in an array.\n\nExample:\nInput: [1, 2, 3, 4, 5]\nOutput: 15",
      testCases: [
        {
          input: "[1, 2, 3, 4, 5]",
          expectedOutput: "15",
          isHidden: false,
          weight: 1
        },
        {
          input: "[10, 20, 30]",
          expectedOutput: "60",
          isHidden: true,
          weight: 1
        }
      ]
    },
    {
      title: "Find Maximum Element",
      description: "Write a function to find the maximum element in an array.\n\nExample:\nInput: [1, 5, 3, 9, 2]\nOutput: 9",
      testCases: [
        {
          input: "[1, 5, 3, 9, 2]",
          expectedOutput: "9",
          isHidden: false,
          weight: 1
        },
        {
          input: "[100, 50, 200, 75]",
          expectedOutput: "200",
          isHidden: true,
          weight: 1
        }
      ]
    }
  ];

  const questions = [];
  
  for (let i = 0; i < numQuestions; i++) {
    const template = mockTemplates[i % mockTemplates.length];
    
    const starterCode = {};
    languages.forEach(lang => {
      if (lang === 'javascript') {
        starterCode[lang] = `function solve(input) {\n    // Your code here\n    return input;\n}`;
      } else if (lang === 'python') {
        starterCode[lang] = `def solve(input):\n    # Your code here\n    return input`;
      } else if (lang === 'java') {
        starterCode[lang] = `public class Solution {\n    public static String solve(String input) {\n        // Your code here\n        return input;\n    }\n}`;
      } else {
        starterCode[lang] = `// Your code here`;
      }
    });

    questions.push({
      title: template.title + (i > 0 ? ` ${i + 1}` : ''),
      description: template.description,
      type: 'coding',
      difficulty: difficulty,
      allowedLanguages: languages,
      points: 5,
      timeLimitSeconds: 600,
      testCases: template.testCases,
      starterCode: starterCode,
      tags: topics
    });
  }

  return questions;
}
