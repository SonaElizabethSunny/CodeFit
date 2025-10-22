import fetch from 'node-fetch';

async function testAuthEndpoints() {
  try {
    console.log('🔍 Testing Authentication and Endpoints...\n');

    // Test 1: Check if manual test endpoints are accessible
    console.log('📡 Test 1: Manual Test Endpoints');
    
    const endpoints = [
      { url: 'http://localhost:3000/api/manual-tests/health/check', desc: 'Health Check' },
      { url: 'http://localhost:3000/api/manual-tests/upload', method: 'POST', desc: 'CSV Upload' },
      { url: 'http://localhost:3000/api/manual-tests/manual', method: 'POST', desc: 'Manual Test Creation' }
    ];

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint.url, {
          method: endpoint.method || 'GET',
          headers: { 'Content-Type': 'application/json' },
          body: endpoint.method === 'POST' ? JSON.stringify({}) : undefined
        });
        
        console.log(`${endpoint.desc}: ${response.status} ${response.statusText}`);
        
        if (response.status === 401) {
          console.log('  ✅ Endpoint accessible, requires authentication');
        } else if (response.status === 404) {
          console.log('  ❌ Endpoint not found - route issue');
        } else if (response.status === 500) {
          console.log('  ❌ Server error');
        }
      } catch (error) {
        console.log(`${endpoint.desc}: ❌ ${error.message}`);
      }
    }

    // Test 2: Check CORS headers
    console.log('\n🌐 Test 2: CORS Configuration');
    try {
      const response = await fetch('http://localhost:3000/api/manual-tests/health/check', {
        method: 'OPTIONS'
      });
      console.log('CORS preflight status:', response.status);
      console.log('Access-Control-Allow-Origin:', response.headers.get('access-control-allow-origin'));
      console.log('Access-Control-Allow-Methods:', response.headers.get('access-control-allow-methods'));
    } catch (error) {
      console.log('CORS test failed:', error.message);
    }

    // Test 3: Check if routes are mounted
    console.log('\n🛣️  Test 3: Route Mounting');
    try {
      const response = await fetch('http://localhost:3000/health');
      console.log('Main health endpoint:', response.status);
      const text = await response.text();
      console.log('Response:', text.substring(0, 100));
    } catch (error) {
      console.log('Main health check failed:', error.message);
    }

    console.log('\n📋 Summary:');
    console.log('- 401 responses = Authentication required (good)');
    console.log('- 404 responses = Route not found (bad)');
    console.log('- 500 responses = Server error (bad)');
    console.log('- Connection errors = Server not running (bad)');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testAuthEndpoints();
