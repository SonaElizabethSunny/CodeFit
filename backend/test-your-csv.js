import fetch from 'node-fetch';
import FormData from 'form-data';
import fs from 'fs';

async function testYourCSV() {
  try {
    console.log('🧪 Testing Your Exact CSV Format...\n');

    // Create CSV with your exact format from the screenshot
    const csvContent = `QuestionID,Topic,Difficulty,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer
1,Fundamentals,Easy,What keyword is used to declare a variable in JavaScript that cannot be re-assigned?,var,let,const,static,const
2,Data Types,Medium,In JavaScript what is the result of typeof null?,null,undefined,object,number,object`;

    console.log('CSV Content:');
    console.log(csvContent);
    console.log('\n');

    // Write to file
    fs.writeFileSync('./your-test.csv', csvContent);

    // Test upload
    const formData = new FormData();
    formData.append('csvFile', fs.createReadStream('./your-test.csv'));

    console.log('Uploading to: http://localhost:3000/api/manual-tests/upload-test');
    
    const response = await fetch('http://localhost:3000/api/manual-tests/upload-test', {
      method: 'POST',
      body: formData
    });

    console.log('Response Status:', response.status);
    const responseText = await response.text();
    console.log('Response Body:', responseText);

    // Clean up
    fs.unlinkSync('./your-test.csv');

    if (response.ok) {
      const data = JSON.parse(responseText);
      if (data.success) {
        console.log('\n✅ SUCCESS! Your CSV format works!');
        console.log('Questions parsed:', data.data.questions.length);
        console.log('First question:', data.data.questions[0]);
      } else {
        console.log('\n❌ CSV parsing failed');
        console.log('Errors:', data.errors);
      }
    } else {
      console.log('\n❌ Upload failed');
      console.log('Check backend logs for details');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testYourCSV();
