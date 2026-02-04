#!/usr/bin/env node

/**
 * Test script to verify Senegalese call center simulation
 */

import http from 'http';

const API_BASE = 'http://localhost:3001';

async function makeRequest(endpoint, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, API_BASE);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          resolve(result);
        } catch (error) {
          console.error(`❌ Failed to parse response: ${data}`);
          resolve(null);
        }
      });
    });

    req.on('error', (error) => {
      console.error(`❌ Request failed: ${endpoint}`, error.message);
      resolve(null);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    
    req.end();
  });
}

async function testSimulation() {
  console.log('🧪 Testing Senegalese Call Center Simulation');
  console.log('============================================');

  // Test 1: Check server health
  console.log('1️⃣ Checking server health...');
  const health = await makeRequest('/api/health');
  if (health) {
    console.log(`✅ Server is ${health.status}`);
  } else {
    console.log('❌ Server not responding');
    return;
  }

  // Test 2: Get current dashboard data
  console.log('\n2️⃣ Getting dashboard data...');
  const dashboard = await makeRequest('/api/dashboard');
  if (dashboard) {
    console.log(`📊 Agents: ${dashboard.agents?.length || 0}`);
    console.log(`📞 Active calls: ${dashboard.activeCalls?.length || 0}`);
    console.log(`⏳ Queued calls: ${dashboard.queuedCalls?.length || 0}`);
    
    if (dashboard.agents) {
      console.log('👥 Agents:');
      dashboard.agents.forEach(agent => {
        console.log(`   • ${agent.name} (${agent.extension}): ${agent.status}`);
      });
    }
  }

  // Test 3: Simulate a call with Senegalese number
  console.log('\n3️⃣ Simulating call with Senegalese number...');
  const callResult = await makeRequest('/api/simulate-call', 'POST', {
    queue: 'Sales',
    callerNumber: '+221 77 123 45 67'
  });
  
  if (callResult && callResult.success) {
    console.log(`✅ Call simulated: ${callResult.callerNumber} → ${callResult.queue}`);
    console.log(`📞 Call ID: ${callResult.callId}`);
  } else {
    console.log('❌ Failed to simulate call');
  }

  // Test 4: Wait and check if call was routed
  console.log('\n4️⃣ Waiting 5 seconds to check call routing...');
  await new Promise(resolve => setTimeout(resolve, 5000));

  const dashboardAfter = await makeRequest('/api/dashboard');
  if (dashboardAfter) {
    console.log(`📞 Active calls after routing: ${dashboardAfter.activeCalls?.length || 0}`);
    console.log(`⏳ Queued calls after routing: ${dashboardAfter.queuedCalls?.length || 0}`);
    
    if (dashboardAfter.activeCalls?.length > 0) {
      console.log('✅ Call was successfully routed to an agent!');
      dashboardAfter.activeCalls.forEach(call => {
        console.log(`   📞 ${call.callerNumber} → Agent ${call.agentExtension} (${call.queue})`);
      });
    } else if (dashboardAfter.queuedCalls?.length > 0) {
      console.log('⚠️  Call is still in queue - checking agent availability');
      dashboardAfter.agents?.forEach(agent => {
        console.log(`   👤 ${agent.name}: ${agent.status}`);
      });
    }
  }

  console.log('\n🎉 Test completed!');
  console.log('💡 Check the dashboard at: http://localhost:5173');
}

// Run the test
testSimulation().catch(error => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});