#!/usr/bin/env node

/**
 * Check SIP Status via AMI
 * Shows the current status of your SIP peers
 */

import AsteriskManager from 'asterisk-manager';
import dotenv from 'dotenv';

dotenv.config();

console.log('📞 Checking SIP Peer Status...\n');

const ami = new AsteriskManager(
  process.env.AMI_PORT || 5038,
  process.env.AMI_HOST || 'localhost',
  process.env.AMI_USERNAME || 'dashboard',
  process.env.AMI_PASSWORD || 'secret',
  true
);

ami.on('connect', () => {
  console.log('✅ Connected to Asterisk AMI');
  console.log('🔍 Checking SIP peer status...\n');
  
  // Get SIP peer status
  ami.action({
    action: 'SIPshowpeer',
    peer: 'syndaw'
  }, (err, res) => {
    if (err) {
      console.log('❌ Error checking syndaw status:', err.message);
    } else {
      console.log('📊 SIP Peer "syndaw" Status:');
      console.log(`   Status: ${res.status || 'Unknown'}`);
      console.log(`   IP Address: ${res.address || 'Not registered'}`);
      console.log(`   Dynamic: ${res.dynamic || 'Unknown'}`);
      console.log('');
      
      if (res.status && res.status.includes('OK')) {
        console.log('✅ syndaw is REGISTERED and ready for calls!');
      } else {
        console.log('⚠️  syndaw appears to be UNREGISTERED');
        console.log('   Make sure your SIP client is connected to 10.160.3.79:5060');
      }
    }
    
    // Also check all peers
    console.log('\n📋 All SIP Peers:');
    ami.action({
      action: 'SIPpeers'
    }, (err, res) => {
      setTimeout(() => ami.disconnect(), 2000);
    });
  });
});

ami.on('managerevent', (event) => {
  if (event.event === 'PeerEntry') {
    const status = event.status === 'OK' ? '✅ ONLINE' : '❌ OFFLINE';
    console.log(`   ${event.objectname}: ${status} (${event.ipaddress}:${event.ipport})`);
  }
});

ami.on('error', (err) => {
  console.log('❌ AMI Error:', err.message);
  process.exit(1);
});

ami.on('disconnect', () => {
  console.log('\n🔌 AMI connection closed');
  process.exit(0);
});