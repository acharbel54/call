#!/usr/bin/env node

/**
 * Real-time Registration Monitor
 * Watches for SIP registration events in real-time
 */

import AsteriskManager from 'asterisk-manager';
import dotenv from 'dotenv';

dotenv.config();

console.log('👀 Monitoring SIP Registration Events...\n');
console.log('🔄 Watching for syndaw registration...');
console.log('📡 Press Ctrl+C to stop\n');

const ami = new AsteriskManager(
  process.env.AMI_PORT || 5038,
  process.env.AMI_HOST || 'localhost',
  process.env.AMI_USERNAME || 'dashboard',
  process.env.AMI_PASSWORD || 'secret',
  true
);

ami.on('connect', () => {
  console.log('✅ Connected to Asterisk AMI - monitoring events...\n');
});

ami.on('managerevent', (event) => {
  // Monitor registration-related events
  if (event.event === 'PeerStatus') {
    const timestamp = new Date().toLocaleTimeString();
    const peer = event.peer.replace('SIP/', '');
    const status = event.peerstatus;
    const address = event.address || 'No address';
    
    if (peer === 'syndaw') {
      console.log(`🎯 [${timestamp}] SYNDAW STATUS CHANGE:`);
      console.log(`   Peer: ${peer}`);
      console.log(`   Status: ${status}`);
      console.log(`   Address: ${address}`);
      console.log('');
      
      if (status === 'Registered') {
        console.log('🎉 SYNDAW IS NOW REGISTERED! Ready for testing!');
      }
    } else {
      console.log(`📡 [${timestamp}] ${peer}: ${status} (${address})`);
    }
  }
  
  // Monitor device state changes
  if (event.event === 'DeviceStateChange' && event.device.includes('syndaw')) {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`🔄 [${timestamp}] Device State: ${event.device} -> ${event.state}`);
  }
  
  // Monitor new channels (calls)
  if (event.event === 'Newchannel' && event.channel.includes('syndaw')) {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`📞 [${timestamp}] NEW CALL: ${event.channel}`);
    console.log('   🎯 This should appear on your dashboard!');
  }
  
  // Monitor hangups
  if (event.event === 'Hangup' && event.channel.includes('syndaw')) {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`📴 [${timestamp}] CALL ENDED: ${event.channel}`);
  }
});

ami.on('error', (err) => {
  console.log('❌ AMI Error:', err.message);
});

ami.on('disconnect', () => {
  console.log('🔌 AMI connection closed');
  process.exit(0);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping registration monitor...');
  ami.disconnect();
});