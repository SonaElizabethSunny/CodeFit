import fetch from 'node-fetch';
import FormData from 'form-data';
import fs from 'fs';

async function testUploadEndpoint() {
  try {
    console.log('🧪 Testing Upload Endpoint from Frontend perspective...\n');

    // Create test CSV
    const csvContent = `QuestionID,Topic,Difficulty,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer
1,JavaScript,Easy,What is JavaScript?,Language,Database,OS,Framework,Language`;

    fs.writeFileSync('./test-upload.csv', csvContent);

    // Test the exact same request the frontend makes
    const formData = new FormData();
    formData.append('csvFile', fs.createReadStream('./test-upload.csv'));

    console.log('Testing: http://localhost:3000/api/manual-tests/upload-test');
    
    const response = await fetch('http://localhost:3000/api/manual-tests/upload-test', {
      method: 'POST',
      body: formData,
      headers: {
        // Simulate frontend request
        'Origin': 'http://localhost:3001'
      }
    });

    console.log('Status:', response.status);
    console.log('Headers:', Object.fromEntries(response.headers.entries()));
    
    const text = await response.text();
    console.log('Response:', text);

    // Clean up
    fs.unlinkSync('./test-upload.csv');

    if (response.ok) {
      console.log('\n✅ Upload endpoint is working!');
      const data = JSON.parse(text);
      if (data.success) {
        console.log('✅ CSV parsing successful');
        console.log('Questions found:', data.data?.questions?.length || 0);
      }
    } else {
      console.log('\n❌ Upload endpoint failed');
      console.log('This is the same error the frontend is getting');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

testUploadEndpoint();
