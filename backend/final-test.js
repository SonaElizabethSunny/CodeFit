import fetch from 'node-fetch';

async function testFinalEndpoint() {
  try {
    console.log('🧪 Testing Final AI Generation Endpoint...\n');
    
    const response = await fetch('http://localhost:3000/api/tests-v2/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jobId: "12345",
        numQuestions: 3,
        difficulty: "medium",
        languages: ["javascript"],
        topics: ["arrays", "loops"]
      })
    });
    
    console.log('📊 Response Status:', response.status);
    console.log('📋 Response Headers:', Object.fromEntries(response.headers.entries()));
    
    const responseText = await response.text();
    console.log('📄 Raw Response:', responseText);
    
    try {
      const data = JSON.parse(responseText);
      console.log('\n✅ Parsed JSON Response:');
      console.log(JSON.stringify(data, null, 2));
      
      if (data.success && data.test && data.test.questions) {
        console.log('\n🎉 SUCCESS! AI Generation endpoint is working correctly!');
        console.log(`Generated ${data.test.questions.length} questions`);
        console.log(`Test title: ${data.test.title}`);
      } else {
        console.log('\n⚠️  Response structure is not as expected');
      }
    } catch (parseError) {
      console.log('\n❌ Failed to parse JSON:', parseError.message);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testFinalEndpoint();
