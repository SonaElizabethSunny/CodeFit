import fetch from 'node-fetch';

async function testAIEndpoint() {
  try {
    console.log('Testing AI Generation Endpoint...');
    
    // First, let's test the test endpoint
    const testResponse = await fetch('http://localhost:3000/api/tests-v2/test');
    const testData = await testResponse.json();
    console.log('Test endpoint response:', testData);
    
    // Test simple endpoint first
    console.log('\n--- Testing Simple Endpoint ---');
    const simpleResponse = await fetch('http://localhost:3000/api/tests-v2/simple-test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        test: 'data'
      })
    });
    
    console.log('Simple endpoint status:', simpleResponse.status);
    const simpleData = await simpleResponse.json();
    console.log('Simple endpoint response:', simpleData);
    
    // Now test the actual AI generation endpoint (test version without auth)
    console.log('\n--- Testing AI Generation Endpoint ---');
    const aiResponse = await fetch('http://localhost:3000/api/tests-v2/generate-test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // In a real scenario, you'd need: 'Authorization': 'Bearer your-jwt-token'
      },
      body: JSON.stringify({
        jobId: "12345",
        numQuestions: 3,
        difficulty: "medium",
        languages: ["javascript"],
        topics: ["arrays", "loops"]
      })
    });
    
    console.log('AI endpoint status:', aiResponse.status);
    const aiData = await aiResponse.json();
    console.log('AI endpoint response:', JSON.stringify(aiData, null, 2));
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testAIEndpoint();
