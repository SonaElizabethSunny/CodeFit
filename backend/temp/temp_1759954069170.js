
        const readline = require('readline');
        const rl = readline.createInterface({
          input: process.stdin,
          output: process.stdout
        });

        let inputLines = ``.split('\n').filter(line => line.trim() !== '');
        let currentLine = 0;

        function input() {
          return inputLines[currentLine++] || '';
        }

        console.log = (...args) => {
          process.stdout.write(args.join(' ') + '\n');
        };

        try {
          console.log("Hello, World!");
        } catch (error) {
          console.error('Runtime Error:', error.message);
          process.exit(1);
        }
      