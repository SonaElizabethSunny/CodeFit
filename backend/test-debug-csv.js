import fetch from 'node-fetch';
import FormData from 'form-data';
import fs from 'fs';

async function testDebugCSV() {
  try {
    console.log('🔧 Testing Debug CSV Upload...\n');

    // Create simple CSV
    const csvContent = `QuestionID,Topic,Difficulty,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer
1,JavaScript,Easy,What is JavaScript?,Language,Database,OS,Framework,const`;

    fs.writeFileSync('./debug-test.csv', csvContent);

    const formData = new FormData();
    formData.append('csvFile', fs.createReadStream('./debug-test.csv'));

    console.log('Testing debug endpoint: /api/manual-tests/upload-debug');
    
    const response = await fetch('http://localhost:3000/api/manual-tests/upload-debug', {
      method: 'POST',
      body: formData
    });

    console.log('Status:', response.status);
    const text = await response.text();
    console.log('Response:', text);

    fs.unlinkSync('./debug-test.csv');

    if (response.ok) {
      console.log('\n✅ Debug endpoint working!');
    } else {
      console.log('\n❌ Debug endpoint failed');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testDebugCSV();
