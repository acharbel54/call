#!/usr/bin/env node

/**
 * Test Real Call via AMI
 * Makes a test call through your VMware Asterisk server
 */

import AsteriskManager from 'asterisk-manager';
import dotenv from 'dotenv';

dotenv.config();

console.log('📞 Testing Real Call via AMI...\n');

const ami = new AsteriskManager(
  process.env.AMI_PORT || 5038,
  process.env.AMI_HOST || 'localhost',
  process.env.AMI_USERNAME || 'dashboard',
  process.env.AMI_PASSWORD || 'secret',
  true
);

ami.on('connect', () => {
  console.log('✅ Connected to Asterisk AMI');
  console.log('🎯 Making test call...\n');
  
  // Make a test call - this will create AMI events that your dashboard will see
  ami.action({
    action: 'Originate',
    channel: 'Local/s@test',
    context: 'test',
    exten: 's',
    priority: 1,
    timeout: 30000,
    callerid: 'Test Call <+221 77 123 45 67>',
    variable: 'QUEUE=Sales'
  }, (err, res) => {
    if (err) {
      console.log('❌ Call failed:', err.message);
    } else {
      console.log('✅ Call initiated successfully');
      console.log('📊 Watch your dashboard for real-time updates!');
    }
    
    setTimeout(() => {
      ami.disconnect();
    }, 2000);
  });
});

ami.on('error', (err) => {
  console.log('❌ AMI Error:', err.message);
  process.exit(1);
});

ami.on('disconnect', () => {
  console.log('🔌 AMI connection closed');
  process.exit(0);
});

ami.on('managerevent', (event) => {
  console.log(`📡 AMI Event: ${event.event}`, event);
});