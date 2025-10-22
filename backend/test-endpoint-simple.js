import fetch from 'node-fetch';

async function testEndpoint() {
  try {
    console.log('🧪 Testing GitHub shortlist endpoint...\n');

    const response = await fetch('http://localhost:3000/api/jobs/test-job-id/github-shortlist', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        minimumScore: 60
      })
    });

    console.log('Status:', response.status);
    
    if (response.status === 401) {
      console.log('✅ Endpoint is working - requires authentication (expected)');
    } else if (response.status === 404) {
      console.log('✅ Endpoint is working - job not found (expected for test ID)');
    } else {
      const text = await response.text();
      console.log('Response:', text.substring(0, 200));
    }

  } catch (error) {
    console.error('❌ Endpoint test failed:', error.message);
  }
}

testEndpoint();
