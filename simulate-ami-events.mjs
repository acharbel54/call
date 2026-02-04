#!/usr/bin/env node

/**
 * AMI Event Simulator
 * Simulates realistic Asterisk AMI events for testing the dashboard
 */

import { io } from 'socket.io-client';
import dotenv from 'dotenv';

dotenv.config();

const socket = io(process.env.VITE_SOCKET_URL || 'http://localhost:3001');

console.log('🎭 Starting AMI Event Simulation...');
console.log('📡 Connecting to Socket.IO server...');

const senegalPhoneNumbers = [
  '+221 77 123 45 67',
  '+221 78 234 56 78', 
  '+221 76 345 67 89',
  '+221 70 456 78 90',
  '+221 77 567 89 01',
  '+221 78 678 90 12',
  '+221 76 789 01 23',
  '+221 70 890 12 34'
];

const queues = ['Sales', 'Support', 'Accounting'];
const agents = [
  { extension: '101', name: 'Awa Diop' },
  { extension: '102', name: 'Mamadou Ndiaye' },
  { extension: '103', name: 'Fatou Fall' },
  { extension: '104', name: 'Ousmane Ba' }
];

let callCounter = 1000;
let activeCalls = new Map();

socket.on('connect', () => {
  console.log('✅ Connected to Socket.IO server');
  console.log('🎬 Starting realistic call center simulation...\n');
  
  // Start simulation
  startSimulation();
});

socket.on('disconnect', () => {
  console.log('❌ Disconnected from Socket.IO server');
});

function startSimulation() {
  // Simulate incoming calls every 10-30 seconds
  setInterval(() => {
    if (Math.random() > 0.3) { // 70% chance of new call
      simulateIncomingCall();
    }
  }, 10000 + Math.random() * 20000);

  // Simulate agent status changes
  setInterval(() => {
    if (Math.random() > 0.7) { // 30% chance
      simulateAgentStatusChange();
    }
  }, 15000 + Math.random() * 30000);

  // Start with some initial calls
  setTimeout(() => simulateIncomingCall(), 2000);
  setTimeout(() => simulateIncomingCall(), 5000);
  setTimeout(() => simulateIncomingCall(), 8000);
}

function simulateIncomingCall() {
  const callId = `CALL-${callCounter++}`;
  const callerNumber = senegalPhoneNumbers[Math.floor(Math.random() * senegalPhoneNumbers.length)];
  const queue = queues[Math.floor(Math.random() * queues.length)];
  const position = Math.floor(Math.random() * 3) + 1;

  console.log(`📞 Incoming call: ${callId} from ${callerNumber} to ${queue} queue`);

  // Emit QueueCallerJoin event
  const joinEvent = {
    event: 'QueueCallerJoin',
    uniqueid: callId,
    queue: queue,
    calleridnum: callerNumber,
    calleridname: 'Unknown',
    position: position,
    count: position
  };

  socket.emit('ami-event', joinEvent);
  activeCalls.set(callId, { queue, callerNumber, joinTime: Date.now() });

  // Simulate call routing after 2-10 seconds
  const routingDelay = 2000 + Math.random() * 8000;
  setTimeout(() => {
    if (activeCalls.has(callId)) {
      if (Math.random() > 0.2) { // 80% chance call gets answered
        simulateCallAnswer(callId);
      } else { // 20% chance call gets abandoned
        simulateCallAbandon(callId);
      }
    }
  }, routingDelay);
}

function simulateCallAnswer(callId) {
  const call = activeCalls.get(callId);
  if (!call) return;

  // Find available agent
  const availableAgents = agents.filter(agent => 
    !Array.from(activeCalls.values()).some(c => c.agentExtension === agent.extension)
  );

  if (availableAgents.length === 0) {
    // No agents available, call might be abandoned
    setTimeout(() => {
      if (activeCalls.has(callId) && Math.random() > 0.5) {
        simulateCallAbandon(callId);
      }
    }, 5000 + Math.random() * 10000);
    return;
  }

  const agent = availableAgents[Math.floor(Math.random() * availableAgents.length)];
  const holdTime = Math.floor((Date.now() - call.joinTime) / 1000);

  console.log(`✅ Call ${callId} answered by agent ${agent.extension} (${agent.name}) after ${holdTime}s`);

  // Update call info
  call.agentExtension = agent.extension;
  call.agentName = agent.name;
  call.answerTime = Date.now();

  // Emit AgentConnect event
  const connectEvent = {
    event: 'AgentConnect',
    uniqueid: callId,
    queue: call.queue,
    membername: agent.extension,
    holdtime: holdTime,
    calleridnum: call.callerNumber
  };

  socket.emit('ami-event', connectEvent);

  // Simulate call completion after 30-180 seconds
  const talkTime = 30 + Math.random() * 150;
  setTimeout(() => {
    simulateCallComplete(callId, Math.floor(talkTime));
  }, talkTime * 1000);
}

function simulateCallComplete(callId, talkTime) {
  const call = activeCalls.get(callId);
  if (!call) return;

  console.log(`🏁 Call ${callId} completed after ${talkTime}s talk time`);

  // Emit AgentComplete event
  const completeEvent = {
    event: 'AgentComplete',
    uniqueid: callId,
    queue: call.queue,
    membername: call.agentExtension,
    talktime: talkTime,
    holdtime: Math.floor((call.answerTime - call.joinTime) / 1000)
  };

  socket.emit('ami-event', completeEvent);
  activeCalls.delete(callId);
}

function simulateCallAbandon(callId) {
  const call = activeCalls.get(callId);
  if (!call) return;

  const holdTime = Math.floor((Date.now() - call.joinTime) / 1000);
  console.log(`❌ Call ${callId} abandoned after ${holdTime}s wait time`);

  // Emit QueueCallerAbandon event
  const abandonEvent = {
    event: 'QueueCallerAbandon',
    uniqueid: callId,
    queue: call.queue,
    holdtime: holdTime,
    calleridnum: call.callerNumber,
    position: 1
  };

  socket.emit('ami-event', abandonEvent);
  activeCalls.delete(callId);
}

function simulateAgentStatusChange() {
  const agent = agents[Math.floor(Math.random() * agents.length)];
  const statuses = ['available', 'paused', 'unavailable'];
  const status = statuses[Math.floor(Math.random() * statuses.length)];

  console.log(`👤 Agent ${agent.extension} (${agent.name}) status changed to: ${status}`);

  // Emit QueueMemberStatus event
  const statusEvent = {
    event: 'QueueMemberStatus',
    name: agent.extension,
    interface: `SIP/${agent.extension}`,
    status: status === 'available' ? '1' : status === 'paused' ? '2' : '5',
    paused: status === 'paused' ? '1' : '0'
  };

  socket.emit('ami-event', statusEvent);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping AMI simulation...');
  socket.disconnect();
  process.exit(0);
});

console.log('\n💡 Simulation running! Press Ctrl+C to stop');
console.log('📊 Watch your dashboard for real-time updates');