import fetch from 'node-fetch';

async function testGithubShortlist() {
  try {
    console.log('🧪 Testing GitHub Shortlist Endpoint...\n');

    // Test the shortlist endpoint
    console.log('Testing: POST /api/github/shortlist');
    
    const response = await fetch('http://localhost:3000/api/github/shortlist', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        jobId: 'dummy-job-id'
      })
    });

    console.log('Status:', response.status);
    const text = await response.text();
    console.log('Response:', text.substring(0, 200));

    if (response.status === 401) {
      console.log('\n✅ Endpoint is accessible and requires authentication (expected)');
      console.log('✅ The "Cannot POST /api/github/shortlist" error should be fixed');
    } else if (response.status === 404) {
      console.log('\n❌ Endpoint not found - route issue');
    } else {
      console.log('\n✅ Endpoint responding');
    }

    console.log('\n📋 Summary:');
    console.log('- 401 = Authentication required (good)');
    console.log('- 404 = Route not found (bad)');
    console.log('- 500 = Server error (check logs)');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testGithubShortlist();
