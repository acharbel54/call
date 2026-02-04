#!/usr/bin/env node

/**
 * Quick test to verify server starts with AMI configuration
 */

import { spawn } from 'child_process';

console.log('🧪 Testing server startup with AMI enabled...\n');

const serverProcess = spawn('npm', ['run', 'server'], {
  stdio: 'pipe',
  shell: true
});

let output = '';
let hasStarted = false;
let hasAMIAttempt = false;

// Capture output
serverProcess.stdout.on('data', (data) => {
  const text = data.toString();
  output += text;
  console.log(text.trim());
  
  if (text.includes('Server running on port')) {
    hasStarted = true;
  }
  
  if (text.includes('AMI connection') || text.includes('Connected to Asterisk AMI') || text.includes('AMI Connection Error')) {
    hasAMIAttempt = true;
  }
});

serverProcess.stderr.on('data', (data) => {
  const text = data.toString();
  output += text;
  console.error(text.trim());
});

// Kill server after 10 seconds
setTimeout(() => {
  console.log('\n🔄 Stopping test server...');
  serverProcess.kill('SIGTERM');
  
  setTimeout(() => {
    console.log('\n📊 Test Results:');
    console.log(`✅ Server Started: ${hasStarted ? 'YES' : 'NO'}`);
    console.log(`📡 AMI Connection Attempted: ${hasAMIAttempt ? 'YES' : 'NO'}`);
    
    if (hasStarted) {
      console.log('\n🎉 Server starts successfully with AMI configuration!');
      
      if (hasAMIAttempt) {
        console.log('📡 AMI connection was attempted (this is expected to fail without Asterisk)');
      }
      
      console.log('\n🚀 Next Steps:');
      console.log('1. Install and configure Asterisk (see REALTIME_AMI_SETUP.md)');
      console.log('2. Configure Zoiper clients (see ZOIPER_SETUP.md)');
      console.log('3. Start your server: npm run server');
      console.log('4. Start your frontend: npm run dev');
      console.log('5. Make test calls and watch real-time updates!');
      
    } else {
      console.log('\n❌ Server failed to start. Check the error messages above.');
    }
    
    process.exit(0);
  }, 1000);
}, 10000);

serverProcess.on('error', (error) => {
  console.error('❌ Failed to start server:', error.message);
  process.exit(1);
});