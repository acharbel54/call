#!/usr/bin/env node

/**
 * AMI Connection Test Script
 * Tests the connection to Asterisk AMI and provides setup guidance
 */

import AsteriskManager from 'asterisk-manager';
import dotenv from 'dotenv';
import net from 'net';

dotenv.config();

console.log('🔍 Testing AMI Connection to VMware Server...\n');

const amiConfig = {
  host: process.env.AMI_HOST || 'localhost',
  port: parseInt(process.env.AMI_PORT) || 5038,
  username: process.env.AMI_USERNAME || 'dashboard',
  password: process.env.AMI_PASSWORD || 'CallCenter2024!'
};

console.log('📋 VMware Asterisk Configuration:');
console.log(`   Host: ${amiConfig.host}`);
console.log(`   Port: ${amiConfig.port}`);
console.log(`   Username: ${amiConfig.username}`);
console.log(`   Password: ${'*'.repeat(amiConfig.password.length)}`);
console.log('');

if (amiConfig.host === 'localhost' || amiConfig.host === '127.0.0.1') {
  console.log('⚠️  WARNING: AMI_HOST is set to localhost');
  console.log('   For VMware server, update .env with your VM IP address');
  console.log('   Run: find-vmware-ip.bat to discover your VM IP');
  console.log('');
}

// Test 1: Check if port is open
console.log('🔌 Test 1: Checking if AMI port is accessible...');

const socket = new net.Socket();
socket.setTimeout(5000);

socket.on('connect', () => {
  console.log('✅ Port 5038 is accessible');
  socket.destroy();
  testAMIConnection();
});

socket.on('timeout', () => {
  console.log('❌ Connection timeout - Asterisk may not be running');
  socket.destroy();
  showSetupInstructions();
});

socket.on('error', (err) => {
  console.log(`❌ Cannot connect to port 5038: ${err.message}`);
  socket.destroy();
  showSetupInstructions();
});

socket.connect(amiConfig.port, amiConfig.host);

// Test 2: AMI Authentication
function testAMIConnection() {
  console.log('\n🔐 Test 2: Testing AMI authentication...');
  
  const ami = new AsteriskManager(
    amiConfig.port,
    amiConfig.host,
    amiConfig.username,
    amiConfig.password,
    true
  );

  ami.on('connect', () => {
    console.log('✅ AMI connection successful!');
    console.log('🎉 Your Asterisk AMI is properly configured');
    
    // Test basic commands
    testAMICommands(ami);
  });

  ami.on('error', (err) => {
    console.log(`❌ AMI authentication failed: ${err.message}`);
    console.log('\n💡 This usually means:');
    console.log('   1. Wrong username/password in manager.conf');
    console.log('   2. AMI user doesn\'t have proper permissions');
    console.log('   3. AMI is not enabled in Asterisk');
    showAsteriskConfig();
  });

  ami.on('disconnect', () => {
    console.log('🔌 AMI connection closed');
    process.exit(0);
  });
}

function testAMICommands(ami) {
  console.log('\n📊 Test 3: Testing AMI commands...');
  
  // Test queue status
  ami.action({
    action: 'QueueStatus'
  }, (err, res) => {
    if (err) {
      console.log('❌ QueueStatus command failed:', err.message);
    } else {
      console.log('✅ QueueStatus command successful');
    }
  });

  // Test SIP peers
  ami.action({
    action: 'SIPpeers'
  }, (err, res) => {
    if (err) {
      console.log('❌ SIPpeers command failed:', err.message);
    } else {
      console.log('✅ SIPpeers command successful');
    }
  });

  // Test core status
  ami.action({
    action: 'CoreStatus'
  }, (err, res) => {
    if (err) {
      console.log('❌ CoreStatus command failed:', err.message);
    } else {
      console.log('✅ CoreStatus command successful');
      console.log(`📈 Asterisk version: ${res.asteriskversion || 'Unknown'}`);
    }
  });

  setTimeout(() => {
    ami.disconnect();
  }, 3000);
}

function showSetupInstructions() {
  console.log('\n📚 ASTERISK SETUP REQUIRED\n');
  console.log('To enable real-time AMI integration, you need to:');
  console.log('\n1️⃣ Install Asterisk (if not installed):');
  console.log('   Ubuntu/Debian: sudo apt install asterisk');
  console.log('   CentOS/RHEL: sudo yum install asterisk');
  console.log('   Windows: Use WSL or Docker');
  console.log('\n2️⃣ Configure AMI in /etc/asterisk/manager.conf:');
  showAsteriskConfig();
  console.log('\n3️⃣ Restart Asterisk:');
  console.log('   sudo systemctl restart asterisk');
  console.log('   # OR');
  console.log('   sudo asterisk -rx "core reload"');
  console.log('\n4️⃣ Verify Asterisk is running:');
  console.log('   sudo systemctl status asterisk');
  console.log('   sudo asterisk -rx "core show version"');
  console.log('\n💡 For testing without Asterisk:');
  console.log('   Set AMI_ENABLED=false in .env to use simulation mode');
  process.exit(1);
}

function showAsteriskConfig() {
  console.log('\n📄 Required /etc/asterisk/manager.conf:');
  console.log('```ini');
  console.log('[general]');
  console.log('enabled = yes');
  console.log('port = 5038');
  console.log('bindaddr = 0.0.0.0');
  console.log('webenabled = no');
  console.log('');
  console.log('[dashboard]');
  console.log('secret = CallCenter2024!');
  console.log('deny = 0.0.0.0/0.0.0.0');
  console.log('permit = 127.0.0.1/255.255.255.0');
  console.log('permit = 192.168.1.0/255.255.255.0');
  console.log('read = system,call,agent,user,config,command,dtmf,reporting,cdr,dialplan,originate');
  console.log('write = system,call,agent,user,config,command,dtmf,reporting,cdr,dialplan,originate');
  console.log('writetimeout = 5000');
  console.log('displayconnects = yes');
  console.log('```');
}