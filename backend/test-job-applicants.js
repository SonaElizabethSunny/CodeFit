import fetch from 'node-fetch';

async function testJobApplicants() {
  try {
    console.log('🔍 Testing Job Applicants Endpoint...\n');

    // First, let's get the recruiter's jobs to find a job ID
    console.log('1. Testing get recruiter jobs...');
    const jobsResponse = await fetch('http://localhost:3000/api/jobs/recruiter/my-jobs', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
        // Note: This will fail without auth token, but let's see the response
      }
    });

    console.log('Jobs endpoint status:', jobsResponse.status);
    const jobsText = await jobsResponse.text();
    console.log('Jobs response:', jobsText.substring(0, 200));

    // Test applicants endpoint (will need a real job ID)
    console.log('\n2. Testing applicants endpoint...');
    const applicantsResponse = await fetch('http://localhost:3000/api/jobs/DUMMY_ID/applicants', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    console.log('Applicants endpoint status:', applicantsResponse.status);
    const applicantsText = await applicantsResponse.text();
    console.log('Applicants response:', applicantsText.substring(0, 200));

    console.log('\n📋 Summary:');
    console.log('- Both endpoints should return 401 (authentication required)');
    console.log('- If they return 404, there might be a routing issue');
    console.log('- The frontend needs to send proper auth tokens');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testJobApplicants();
