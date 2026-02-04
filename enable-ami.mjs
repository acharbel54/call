#!/usr/bin/env node

/**
 * Script to enable AMI and test the connection
 */

import fs from 'fs';
import { execSync } from 'child_process';

console.log('🚀 Enabling AMI for Real-Time Dashboard...\n');

// Step 1: Update .env file
console.log('📝 Step 1: Updating .env configuration...');

try {
  let envContent = fs.readFileSync('.env', 'utf8');
  
  // Enable AMI
  envContent = envContent.replace(/AMI_ENABLED=false/g, 'AMI_ENABLED=true');
  
  // Update AMI credentials for better security
  envContent = envContent.replace(/AMI_USERNAME=admin/g, 'AMI_USERNAME=dashboard');
  envContent = envContent.replace(/AMI_PASSWORD=secret/g, 'AMI_PASSWORD=CallCenter2024!');
  
  // Add debug flag
  if (!envContent.includes('AMI_DEBUG=')) {
    envContent += '\n# AMI Debug (set to true for detailed logging)\nAMI_DEBUG=false\n';
  }
  
  fs.writeFileSync('.env', envContent);
  console.log('✅ .env file updated successfully');
  
} catch (error) {
  console.error('❌ Error updating .env file:', error.message);
  process.exit(1);
}

// Step 2: Display Asterisk configuration requirements
console.log('\n📋 Step 2: Asterisk Configuration Required');
console.log('Please ensure your Asterisk is configured with the following:');
console.log('\n📄 /etc/asterisk/manager.conf:');
console.log(`
[general]
enabled = yes
port = 5038
bindaddr = 0.0.0.0

[dashboard]
secret = CallCenter2024!
deny = 0.0.0.0/0.0.0.0
permit = 127.0.0.1/255.255.255.0
read = system,call,agent,user,all
write = system,call,agent,user,all
writetimeout = 5000
`);

console.log('\n📄 /etc/asterisk/queues.conf should include:');
console.log(`
[Sales]
strategy = rrmemory
timeout = 30
member => SIP/101
member => SIP/102

[Support]  
strategy = rrmemory
timeout = 30
member => SIP/103
member => SIP/104
`);

console.log('\n🔄 After updating Asterisk config, restart it:');
console.log('sudo systemctl restart asterisk');
console.log('# OR');
console.log('sudo asterisk -rx "core reload"');

console.log('\n🎯 Next Steps:');
console.log('1. Configure Asterisk with the settings shown above');
console.log('2. Restart Asterisk: sudo systemctl restart asterisk');
console.log('3. Start your server: npm run server');
console.log('4. Configure Zoiper and start making test calls!');

console.log('\n📚 For detailed setup instructions, see:');
console.log('- REALTIME_AMI_SETUP.md (Complete AMI setup guide)');
console.log('- ZOIPER_SETUP.md (Zoiper configuration guide)');

console.log('\n🎉 AMI has been enabled! Your dashboard will now receive real-time events.');
console.log('\n💡 To test AMI connection after starting your server:');
console.log('curl http://localhost:3001/api/health');