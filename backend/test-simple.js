import fetch from 'node-fetch';

async function testSimple() {
  try {
    console.log('Testing simple endpoint...');
    
    const response = await fetch('http://localhost:3000/api/manual-tests/simple-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test: 'data' })
    });

    console.log('Status:', response.status);
    const text = await response.text();
    console.log('Response:', text);

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testSimple();
