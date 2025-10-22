import fetch from 'node-fetch';
import FormData from 'form-data';
import fs from 'fs';

async function debugCSVUpload() {
  try {
    console.log('🔍 Debugging CSV Upload Issue...\n');

    // Create your exact CSV format
    const csvContent = `QuestionID,Topic,Difficulty,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer
1,Fundamentals,Easy,What keyword is used to declare a variable in JavaScript that cannot be re-assigned?,var,let,const,static,const
2,Data Types,Medium,In JavaScript, what is the result of typeof null?,null,undefined,object,number,object
3,Scope,Medium,What is the scope of a variable declared with 'let' inside a for-loop?,Global scope,Function scope,Block scope,Lexical scope,Block scope`;

    // Write to temporary file
    const tempFilePath = './debug-test.csv';
    fs.writeFileSync(tempFilePath, csvContent);
    console.log('✅ Created test CSV file');

    // Test 1: Check if endpoint is accessible
    console.log('\n📡 Test 1: Checking endpoint accessibility...');
    try {
      const healthResponse = await fetch('http://localhost:3000/api/manual-tests/health/check');
      console.log('Health check status:', healthResponse.status);
      const healthText = await healthResponse.text();
      console.log('Health response:', healthText.substring(0, 100));
    } catch (error) {
      console.log('❌ Health check failed:', error.message);
    }

    // Test 2: Test CSV upload without authentication
    console.log('\n📤 Test 2: Testing CSV upload (no auth)...');
    const formData = new FormData();
    formData.append('csvFile', fs.createReadStream(tempFilePath));

    try {
      const response = await fetch('http://localhost:3000/api/manual-tests/upload', {
        method: 'POST',
        body: formData
      });

      console.log('Upload response status:', response.status);
      console.log('Upload response headers:', Object.fromEntries(response.headers.entries()));
      
      const responseText = await response.text();
      console.log('Upload response body:', responseText);

      if (response.status === 401) {
        console.log('✅ Endpoint accessible, authentication required (expected)');
      } else if (response.status === 400) {
        console.log('⚠️ Bad request - possible file format issue');
      } else if (response.status === 500) {
        console.log('❌ Server error - check backend logs');
      } else {
        console.log('ℹ️ Unexpected status:', response.status);
      }

    } catch (error) {
      console.log('❌ Upload request failed:', error.message);
      console.log('Error details:', error);
    }

    // Test 3: Check file content
    console.log('\n📄 Test 3: Verifying CSV file content...');
    const fileContent = fs.readFileSync(tempFilePath, 'utf8');
    console.log('File size:', fileContent.length, 'bytes');
    console.log('First 200 characters:');
    console.log(fileContent.substring(0, 200));
    
    const lines = fileContent.split('\n');
    console.log('Number of lines:', lines.length);
    console.log('Header line:', lines[0]);

    // Test 4: Check backend logs
    console.log('\n📋 Test 4: Backend should show logs in the server console');
    console.log('Check the backend terminal for detailed error messages');

    // Clean up
    fs.unlinkSync(tempFilePath);
    console.log('\n🧹 Cleaned up test file');

    console.log('\n🎯 Summary:');
    console.log('- If you see 401: Authentication is working, you need to login first');
    console.log('- If you see 400: Check the CSV format or file upload');
    console.log('- If you see 500: Check backend console for detailed error');
    console.log('- If connection fails: Check if backend is running on port 3000');

  } catch (error) {
    console.error('❌ Debug test failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

debugCSVUpload();
