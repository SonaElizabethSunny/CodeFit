import fetch from 'node-fetch';
import FormData from 'form-data';
import fs from 'fs';

async function testCSVUploadSimple() {
  try {
    console.log('🧪 Testing CSV Upload (Simple)...\n');

    // Create a simple test CSV file
    const csvContent = `QuestionID,Topic,Difficulty,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer
1,JavaScript,Easy,What is JavaScript?,Language,Database,OS,Framework,Language`;

    // Write to temporary file
    const tempFilePath = './simple-test.csv';
    fs.writeFileSync(tempFilePath, csvContent);

    // Create form data
    const formData = new FormData();
    formData.append('csvFile', fs.createReadStream(tempFilePath));

    // Test the upload endpoint
    console.log('Sending request to: http://localhost:3000/api/manual-tests/upload');
    
    const response = await fetch('http://localhost:3000/api/manual-tests/upload', {
      method: 'POST',
      body: formData
    });

    console.log('Response Status:', response.status);
    console.log('Response Headers:', Object.fromEntries(response.headers.entries()));
    
    const responseText = await response.text();
    console.log('Response Body:', responseText);

    // Clean up
    fs.unlinkSync(tempFilePath);

    if (response.status === 401) {
      console.log('\n✅ Endpoint is accessible (401 = needs authentication)');
    } else if (response.status === 400) {
      console.log('\n⚠️ Bad request - check file format');
    } else if (response.ok) {
      console.log('\n✅ CSV upload successful!');
    } else {
      console.log('\n❌ Unexpected response');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

testCSVUploadSimple();
