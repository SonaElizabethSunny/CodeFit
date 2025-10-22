import fetch from 'node-fetch';

async function testManualTestCreation() {
  try {
    console.log('Testing Manual Test Creation...');
    
    // Test data
    const testData = {
      title: "Sample Manual Test",
      description: "This is a test created via API",
      duration: 60,
      questions: [
        {
          title: "What is JavaScript?",
          description: "Choose the correct definition of JavaScript",
          type: "MCQ",
          marks: 2,
          options: {
            A: "A programming language",
            B: "A markup language", 
            C: "A database",
            D: "An operating system"
          },
          correctAnswer: "A"
        }
      ],
      codingQuestions: [
        {
          title: "Reverse a String",
          description: "Write a function to reverse a given string",
          points: 10,
          timeLimit: 30,
          allowedLanguages: ["javascript", "python"],
          constraints: "String length <= 1000",
          sampleInput: "hello",
          sampleOutput: "olleh",
          testCases: [
            {
              input: "hello",
              expectedOutput: "olleh",
              isHidden: false
            }
          ]
        }
      ],
      instructions: "Please read all questions carefully",
      status: "draft"
    };

    const response = await fetch('http://localhost:3000/api/manual-tests/manual', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Note: In real usage, you'd need a valid JWT token
        // 'Authorization': 'Bearer your-jwt-token'
      },
      body: JSON.stringify(testData)
    });

    console.log('Response Status:', response.status);
    const responseText = await response.text();
    console.log('Response:', responseText);

    if (response.ok) {
      const data = JSON.parse(responseText);
      console.log('\n✅ SUCCESS! Manual test creation endpoint is working!');
      console.log('Test ID:', data.data?.testId);
    } else {
      console.log('\n❌ Test creation failed');
      console.log('Error:', responseText);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testManualTestCreation();
